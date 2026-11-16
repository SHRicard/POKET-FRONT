import { getBleManager } from '../ble/manager';
import { assertValidBleProfile, type BleTextProfile } from '../ble/profile';
import { DEVICE_KIND_GENERIC_BLE, GENERIC_BLE_DEFAULT_NAME } from '../constants';
import type { FileStore } from '../file-store';
import { assertValidDialect } from '../text-protocol/dialect';
import type { FileTransferFactory } from '../text-protocol/file-transfer';
import { createSyncCommandFileTransfer } from '../text-protocol/sync-command-file-transfer';
import { TextProtocolAdapter } from '../text-protocol/text-protocol-adapter';
import { BleLineTransport, type BleManagerPort } from '../transports/ble';

export interface BleAdapterOptions {
  bleDeviceId: string;
  profile: BleTextProfile;
  fileStore: FileStore;
  /** Device kind reported to the backend. */
  kind?: string;
  name?: string;
  model?: string;
  /** How files are downloaded. Default: the best-effort `SYNC` strategy. */
  fileTransfer?: FileTransferFactory;
  /** Injected in tests; defaults to the app-wide `BleManager` (loaded lazily). */
  manager?: BleManagerPort;
}

/**
 * Builds a `RecorderAdapter` for any BLE recorder that speaks a text protocol described by a
 * `BleTextProfile` (UUIDs + dialect).
 *
 * File download uses the best-effort `SYNC` strategy (see `sync-command-file-transfer.ts`) and is
 * only offered when the profile has a binary notify characteristic.
 */
export function createBleTextAdapter(options: BleAdapterOptions): TextProtocolAdapter {
  const { profile, bleDeviceId } = options;
  if (!bleDeviceId) throw new Error('A BLE device id is required');
  assertValidBleProfile(profile);
  assertValidDialect(profile.dialect);

  const transport = new BleLineTransport(options.manager ?? getBleManager(), bleDeviceId, profile);
  return new TextProtocolAdapter({
    kind: options.kind ?? DEVICE_KIND_GENERIC_BLE,
    name: options.name ?? GENERIC_BLE_DEFAULT_NAME,
    model: options.model,
    transport,
    dialect: profile.dialect,
    fileStore: options.fileStore,
    sessionKey: profile.sessionKey,
    fileTransfer: profile.audioNotifyUuid
      ? (options.fileTransfer ?? createSyncCommandFileTransfer)
      : undefined,
    // The BLE id is stable per phone (MAC on Android, per-install UUID on iOS): good enough as a
    // last resort when the firmware does not answer the MAC command.
    fallbackHardwareId: bleDeviceId,
  });
}

export type GenericBleAdapterOptions = Omit<BleAdapterOptions, 'kind'>;

export function createGenericBleAdapter(options: GenericBleAdapterOptions): TextProtocolAdapter {
  return createBleTextAdapter({ ...options, kind: DEVICE_KIND_GENERIC_BLE });
}
