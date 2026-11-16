import { File } from 'expo-file-system';

import { selectCachedSettings } from '@/features/settings';
import { uploadRecordingFile } from '@/features/recordings';
import { store } from '@/shared/store';
import type { DeviceKind } from '@/shared/types/api';
import {
  createPersistentKeyValueStore,
  createSyncLedger,
  type RemoteRecordingsPort,
  type SyncLedger,
  type SyncSettings,
  type UploadPort,
} from '@/sync';

import { devicesApi } from '../api/devices-api';

const DEVICE_KINDS: readonly DeviceKind[] = ['pocket', 'generic_ble', 'usb', 'phone_mic', 'import'];
const FALLBACK_DEVICE_KIND: DeviceKind = 'generic_ble';

/** Maps the free-form adapter kind to a kind the backend accepts. */
export function toDeviceKind(kind: string): DeviceKind {
  return DEVICE_KINDS.find((candidate) => candidate === kind) ?? FALLBACK_DEVICE_KIND;
}

let ledger: SyncLedger | null = null;

/** Persistent ledger of imported device files, created on first use (it opens a database). */
export function getSyncLedger(): SyncLedger {
  ledger ??= createSyncLedger(createPersistentKeyValueStore());
  return ledger;
}

/** Asks the backend (always fresh) which device files are already in the cloud. */
export const remoteRecordingsPort: RemoteRecordingsPort = {
  listUploadedPaths: (deviceId) =>
    store
      .dispatch(devicesApi.endpoints.getUploadedPaths.initiate(deviceId, { subscribe: false, forceRefetch: true }))
      .unwrap(),
};

/** Uploads a downloaded device file through the shared 3-step upload flow. */
export const uploadPort: UploadPort = {
  async upload(input) {
    const { recording } = await uploadRecordingFile({
      localUri: input.localUri,
      recordedAt: input.recordedAt,
      deviceId: input.deviceId,
      deviceKind: toDeviceKind(input.deviceKind),
      devicePath: input.devicePath,
      mime: input.mime,
      sizeBytes: input.sizeBytes,
      sha256: input.sha256,
    });
    return { recordingId: recording.id };
  },
};

/**
 * Sync settings read at run time from the user's settings. While they are unknown the engine
 * is told that privacy mode is on, so nothing leaves the device by mistake.
 */
export function readSyncSettings(): SyncSettings {
  const settings = selectCachedSettings(store.getState());
  return {
    privacyMode: settings?.privacy_mode ?? true,
    autoImport: settings?.auto_upload ?? false,
    // Unanswered counts as "keep": nothing is deleted from the device without the user's consent.
    deleteAfterUpload: settings?.delete_after_sync === true,
  };
}

/** SHA-256 computed natively, without loading the audio into JS memory. */
export function hashFile(uri: string): Promise<string> {
  return new File(uri).digest('SHA-256');
}
