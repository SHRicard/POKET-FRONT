/**
 * The single place where the device layer (`@/devices`) and the sync engine (`@/sync`) are
 * wired to the app. It owns the active `RecorderAdapter` (not serializable, so it cannot live
 * in Redux) and mirrors its state into the `deviceConnection` slice for the UI.
 *
 * Nothing here depends on a device model: behavior is driven by `adapter.capabilities()`.
 */
import {
  createAdapter,
  errorMessage,
  type AdapterConfig,
  type DeviceEvent,
  type DeviceFile,
  type RecorderAdapter,
} from '@/devices';
import { fetchSettings } from '@/features/settings';
import { api, getErrorMessage, isApiError, LIST_ID } from '@/shared/api';
import { reportError } from '@/shared/lib/report-error';
import { selectIsAuthenticated, store } from '@/shared/store';
import { strings } from '@/shared/strings';
import type { Device } from '@/shared/types/api';
import { readFileHeader, SyncEngine, type SyncLedgerEntry } from '@/sync';

import { devicesApi } from '../api/devices-api';
import { adapterConfigFor, BLE_DEVICE_ID_SETTING } from '../model/adapter-config';
import { connectionActions } from '../model/connection-slice';
import {
  getSyncLedger,
  hashFile,
  readSyncSettings,
  remoteRecordingsPort,
  toDeviceKind,
  uploadPort,
} from './sync-ports';

interface ActiveSession {
  device: Device;
  adapter: RecorderAdapter;
  engine: SyncEngine;
  unsubscribe: () => void;
}

export type RecordingCommand = 'start' | 'stop' | 'pause' | 'resume';

let session: ActiveSession | null = null;

function describeError(error: unknown): string {
  return isApiError(error) ? getErrorMessage(error) : errorMessage(error);
}

function handleDeviceEvent(event: DeviceEvent): void {
  switch (event.type) {
    case 'recording_state':
      store.dispatch(connectionActions.statusUpdated({ recording: event.state }));
      break;
    case 'battery':
      store.dispatch(
        connectionActions.statusUpdated({ batteryPct: event.batteryPct, charging: event.charging }),
      );
      break;
    case 'recording_finished':
      // A new file is ready: bring it over if the user enabled automatic uploads.
      void syncActiveDevice({ manual: false });
      break;
    case 'disconnected':
      session?.unsubscribe();
      session = null;
      store.dispatch(connectionActions.connectionClosed());
      break;
    case 'raw':
      break;
  }
}

async function closeSession(): Promise<void> {
  const closing = session;
  session = null;
  if (!closing) return;
  closing.unsubscribe();
  try {
    await closing.adapter.disconnect();
  } catch (error) {
    reportError('device.disconnect', error);
  }
}

async function activate(device: Device, adapter: RecorderAdapter): Promise<void> {
  const engine = new SyncEngine({
    adapter,
    device: { id: device.id, hardwareId: device.hardware_id },
    ledger: getSyncLedger(),
    remote: remoteRecordingsPort,
    uploader: uploadPort,
    settings: readSyncSettings,
    hash: hashFile,
    readHeader: readFileHeader,
    log: (message, error) => reportError(`sync: ${message}`, error),
  });
  const unsubscribe = adapter.onEvent?.(handleDeviceEvent) ?? (() => undefined);
  session = { device, adapter, engine, unsubscribe };
  store.dispatch(
    connectionActions.connectionEstablished({ deviceId: device.id, capabilities: adapter.capabilities() }),
  );
  await refreshDeviceStatus();
}

/** Connects to a device that is already linked to the account. */
export async function connectLinkedDevice(device: Device): Promise<void> {
  const config = adapterConfigFor(device);
  if (!config) {
    store.dispatch(connectionActions.connectionFailed(strings.device.connectFailed));
    return;
  }
  await closeSession();
  store.dispatch(connectionActions.connectionStarted(device.id));
  const adapter = createAdapter(config);
  try {
    await adapter.connect();
    await activate(device, adapter);
  } catch (error) {
    reportError('device.connect', error);
    store.dispatch(connectionActions.connectionFailed(describeError(error)));
  }
}

/**
 * Connects to a new device (simulator or scanned BLE recorder), links it to the account
 * (`POST /devices`) and keeps the connection as the active session.
 */
export async function linkAndConnectDevice(config: AdapterConfig, scannedName?: string | null): Promise<void> {
  await closeSession();
  store.dispatch(connectionActions.connectionStarted(null));
  const adapter = createAdapter(config);
  try {
    const info = await adapter.connect();
    let device = await store
      .dispatch(
        devicesApi.endpoints.linkDevice.initiate({
          kind: toDeviceKind(adapter.kind),
          name: scannedName ?? info.name,
          model: info.model,
          hardware_id: info.hardwareId,
          firmware_version: info.firmwareVersion,
        }),
      )
      .unwrap();

    if (config.kind !== 'simulator') {
      // Remember how this phone reaches the device so it can reconnect without scanning.
      device = await store
        .dispatch(
          devicesApi.endpoints.updateDevice.initiate({
            id: device.id,
            settings: { ...device.settings, [BLE_DEVICE_ID_SETTING]: config.bleDeviceId },
          }),
        )
        .unwrap();
    }
    await activate(device, adapter);
  } catch (error) {
    reportError('device.link', error);
    try {
      await adapter.disconnect();
    } catch (disconnectError) {
      reportError('device.disconnect', disconnectError);
    }
    store.dispatch(connectionActions.connectionFailed(describeError(error)));
  }
}

export async function disconnectActiveDevice(): Promise<void> {
  await closeSession();
  store.dispatch(connectionActions.connectionClosed());
}

export async function refreshDeviceStatus(): Promise<void> {
  if (!session) return;
  try {
    store.dispatch(connectionActions.statusUpdated(await session.adapter.status()));
  } catch (error) {
    reportError('device.status', error);
    store.dispatch(connectionActions.deviceErrorReported(describeError(error)));
  }
}

/** Runs a recording control. The UI only offers the ones allowed by `capabilities()`. */
export async function sendRecordingCommand(command: RecordingCommand): Promise<void> {
  if (!session) return;
  const { adapter } = session;
  const handlers: Record<RecordingCommand, (() => Promise<void>) | undefined> = {
    start: adapter.startRecording?.bind(adapter),
    stop: adapter.stopRecording?.bind(adapter),
    pause: adapter.pause?.bind(adapter),
    resume: adapter.resume?.bind(adapter),
  };
  const handler = handlers[command];
  if (!handler) return;
  try {
    store.dispatch(connectionActions.deviceErrorReported(null));
    await handler();
  } catch (error) {
    reportError('device.command', error);
    store.dispatch(connectionActions.deviceErrorReported(describeError(error)));
  }
  await refreshDeviceStatus();
}

/** Runs the sync engine against the active device and reports progress to the store. */
export async function syncActiveDevice({ manual }: { manual: boolean }): Promise<void> {
  if (!session) return;
  const { engine, device } = session;
  if (engine.isRunning) return;

  store.dispatch(connectionActions.syncStarted());
  try {
    // The engine reads the settings synchronously: make sure they are loaded first.
    await fetchSettings();
    const result = await engine.run({
      manual,
      onProgress: ({ phase, current, total }) =>
        store.dispatch(connectionActions.syncProgressed({ phase, current, total })),
    });
    store.dispatch(
      connectionActions.syncFinished({
        skipped: result.skipped ?? result.interruptedBy,
        imported: result.imported,
        failedCount: result.failed.length,
      }),
    );
    result.failed.forEach(({ file, error }) => reportError(`sync: ${file.folder}/${file.name}`, error));
  } catch (error) {
    reportError('device.sync', error);
    store.dispatch(connectionActions.syncFinished(null));
    store.dispatch(connectionActions.deviceErrorReported(describeError(error)));
  }
  store.dispatch(
    api.util.invalidateTags([
      { type: 'DeviceFiles', id: device.id },
      { type: 'Recording', id: LIST_ID },
    ]),
  );
}

export async function listDeviceFolders(): Promise<string[]> {
  return session ? session.adapter.listFolders() : [];
}

export async function listDeviceFiles(folder: string): Promise<DeviceFile[]> {
  return session ? session.adapter.listFiles(folder) : [];
}

/** Files of the active device that this phone has already imported. */
export async function listImportedEntries(): Promise<SyncLedgerEntry[]> {
  return session ? getSyncLedger().list(session.device.hardware_id) : [];
}

/** Unlinks a device from the account and forgets its local sync history. */
export async function unlinkDevice(device: Device): Promise<void> {
  if (session?.device.id === device.id) await disconnectActiveDevice();
  await store.dispatch(devicesApi.endpoints.unlinkDevice.initiate(device.id)).unwrap();
  try {
    await getSyncLedger().clear(device.hardware_id);
  } catch (error) {
    reportError('device.ledger', error);
  }
}

/**
 * Ends the device session when the user session ends (sign-out or expired tokens), so the
 * recorder never stays connected, or keeps syncing, on behalf of an account that left.
 *
 * Registered when this module loads: a device session can only exist once it has.
 */
function closeDeviceSessionOnSignOut(): void {
  let wasAuthenticated = selectIsAuthenticated(store.getState());
  store.subscribe(() => {
    const isAuthenticated = selectIsAuthenticated(store.getState());
    const hasSignedOut = wasAuthenticated && !isAuthenticated;
    wasAuthenticated = isAuthenticated;
    if (hasSignedOut && session) void disconnectActiveDevice();
  });
}

closeDeviceSessionOnSignOut();
