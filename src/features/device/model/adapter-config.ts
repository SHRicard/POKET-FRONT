import { POCKET_BLE_PROFILE, SIMULATOR_HARDWARE_ID, type AdapterConfig } from '@/devices';
import type { Device } from '@/shared/types/api';

/** Key of `Device.settings` holding the BLE identifier this phone uses to reach the device. */
export const BLE_DEVICE_ID_SETTING = 'ble_device_id';

export function isSimulatorDevice(device: Pick<Device, 'hardware_id'>): boolean {
  return device.hardware_id === SIMULATOR_HARDWARE_ID;
}

/** Adapter configuration for a device picked from a BLE scan. */
export function bleAdapterConfig(bleDeviceId: string): AdapterConfig {
  return { kind: 'pocket', bleDeviceId };
}

/**
 * Rebuilds the adapter configuration of a linked device, or `null` when this phone does not
 * know how to reach it (e.g. it was linked from another phone and must be scanned again).
 */
export function adapterConfigFor(device: Device): AdapterConfig | null {
  if (isSimulatorDevice(device)) return { kind: 'simulator' };

  const bleDeviceId = device.settings[BLE_DEVICE_ID_SETTING];
  if (typeof bleDeviceId !== 'string' || bleDeviceId.length === 0) return null;

  if (device.kind === 'generic_ble') {
    return { kind: 'generic_ble', bleDeviceId, profile: POCKET_BLE_PROFILE };
  }
  return device.kind === 'pocket' ? bleAdapterConfig(bleDeviceId) : null;
}
