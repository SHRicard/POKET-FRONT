import type { BleManager } from 'react-native-ble-plx';

let sharedManager: BleManager | null = null;

/**
 * Lazily creates the single `BleManager` of the app.
 *
 * `react-native-ble-plx` is loaded with `require` on first use (never at module load) so the
 * simulator / demo mode and jest work in runtimes without the native BLE module (Expo Go, node). Throws if the native module is missing: BLE needs a development build.
 */
export function getBleManager(): BleManager {
  if (!sharedManager) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ble = require('react-native-ble-plx') as typeof import('react-native-ble-plx');
    sharedManager = new ble.BleManager();
  }
  return sharedManager;
}
