import { PermissionsAndroid, Platform, type Permission } from 'react-native';

import { ANDROID_12_API_LEVEL } from '../constants';
import { getBleManager } from './manager';

export interface ScannedRecorder {
  id: string;
  name: string | null;
  rssi: number | null;
}

export interface ScanOptions {
  /** Only report devices advertising one of these services. Default: every BLE device. */
  serviceUuids?: string[];
  /** Scan failures (Bluetooth off, missing permission...). Default: `console.warn`. */
  onError?: (error: Error) => void;
}

export interface BlePermissionOptions {
  /**
   * Also request fine location on Android 12+. Needed unless the config plugin is set with
   * `neverForLocation: true` (in which case pass `false`, the permission is not in the manifest).
   */
  includeLocation?: boolean;
}

function warnScanError(error: Error): void {
  console.warn('[ble] scan error:', error.message);
}

/**
 * Scans for BLE recorders. `onFound` may be called several times for the same device (RSSI
 * updates): de-duplicate by `id`. Returns the function that stops the scan.
 *
 * Throws synchronously if the native BLE module is unavailable (Expo Go).
 */
export function scanForRecorders(
  onFound: (d: ScannedRecorder) => void,
  opts: ScanOptions = {},
): () => void {
  const manager = getBleManager();
  const reportError = opts.onError ?? warnScanError;
  let stopped = false;

  manager
    .startDeviceScan(opts.serviceUuids ?? null, null, (error, device) => {
      if (stopped) return;
      if (error) {
        reportError(error);
        return;
      }
      if (device) onFound({ id: device.id, name: device.name ?? device.localName, rssi: device.rssi });
    })
    .catch(reportError);

  return () => {
    if (stopped) return;
    stopped = true;
    manager.stopDeviceScan().catch(reportError);
  };
}

function androidBlePermissions(includeLocation: boolean): Permission[] {
  const { BLUETOOTH_SCAN, BLUETOOTH_CONNECT, ACCESS_FINE_LOCATION } = PermissionsAndroid.PERMISSIONS;
  const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : Number(Platform.Version);
  if (apiLevel < ANDROID_12_API_LEVEL) return [ACCESS_FINE_LOCATION];
  return includeLocation
    ? [BLUETOOTH_SCAN, BLUETOOTH_CONNECT, ACCESS_FINE_LOCATION]
    : [BLUETOOTH_SCAN, BLUETOOTH_CONNECT];
}

/**
 * Asks for the runtime permissions BLE needs. Android 12+: BLUETOOTH_SCAN + BLUETOOTH_CONNECT
 * (+ location, see options); older Android: fine location. On iOS the system prompts on first
 * use of Bluetooth, so this resolves `true`.
 */
export async function requestBlePermissions(opts: BlePermissionOptions = {}): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const permissions = androidBlePermissions(opts.includeLocation ?? true);
  const results = await PermissionsAndroid.requestMultiple(permissions);
  return permissions.every(
    (permission) => results[permission] === PermissionsAndroid.RESULTS.GRANTED,
  );
}
