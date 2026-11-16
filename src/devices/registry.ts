import { createGenericBleAdapter } from './adapters/generic-ble';
import { createPocketBleAdapter } from './adapters/pocket-ble';
import { createSimulatorAdapter } from './adapters/simulator';
import type { BleTextProfile } from './ble/profile';
import type { FileStore } from './file-store';
import type { RecorderAdapter } from './types';

export type AdapterConfig =
  | { kind: 'simulator' }
  | { kind: 'pocket'; bleDeviceId: string }
  | { kind: 'generic_ble'; bleDeviceId: string; profile: BleTextProfile };

export interface AdapterDeps {
  /** Where downloads are written. Defaults to the app document directory (`expo-file-system`). */
  fileStore?: FileStore;
}

let defaultFileStore: FileStore | null = null;

/** Loaded on demand so tests that inject a `FileStore` never touch the native module. */
function getDefaultFileStore(): FileStore {
  if (!defaultFileStore) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const module = require('./expo-file-store') as typeof import('./expo-file-store');
    defaultFileStore = module.createExpoFileStore();
  }
  return defaultFileStore;
}

/** Single entry point the app uses to obtain a `RecorderAdapter` for a stored device. */
export function createAdapter(config: AdapterConfig, deps: AdapterDeps = {}): RecorderAdapter {
  const fileStore = deps.fileStore ?? getDefaultFileStore();
  switch (config.kind) {
    case 'simulator':
      return createSimulatorAdapter({ fileStore });
    case 'pocket':
      return createPocketBleAdapter({ bleDeviceId: config.bleDeviceId, fileStore });
    case 'generic_ble':
      return createGenericBleAdapter({
        bleDeviceId: config.bleDeviceId,
        profile: config.profile,
        fileStore,
      });
    default: {
      const unknown: never = config;
      throw new Error(`Unknown adapter config: ${JSON.stringify(unknown)}`);
    }
  }
}
