import { POCKET_BLE_PROFILE } from '../ble/profile';
import { DEVICE_KIND_POCKET, POCKET_DEFAULT_NAME } from '../constants';
import type { FileStore } from '../file-store';
import { createSizedDownloadFileTransfer } from '../text-protocol/sized-download-file-transfer';
import type { TextProtocolAdapter } from '../text-protocol/text-protocol-adapter';
import type { BleManagerPort } from '../transports/ble';
import { createBleTextAdapter } from './generic-ble';

export interface PocketBleAdapterOptions {
  bleDeviceId: string;
  fileStore: FileStore;
  name?: string;
  manager?: BleManagerPort;
}

/** The Pocket recorder: the generic BLE text adapter with the Pocket GATT profile and dialect. */
export function createPocketBleAdapter(options: PocketBleAdapterOptions): TextProtocolAdapter {
  return createBleTextAdapter({
    ...options,
    kind: DEVICE_KIND_POCKET,
    name: options.name ?? POCKET_DEFAULT_NAME,
    model: POCKET_DEFAULT_NAME,
    profile: POCKET_BLE_PROFILE,
    fileTransfer: createSizedDownloadFileTransfer,
  });
}
