/**
 * Public API of the device layer.
 *
 * Importing this module never loads `react-native-ble-plx` nor `expo-file-system`: both are
 * required lazily (first BLE use / first default `FileStore` use), so demo mode and tests run
 * without native BLE.
 */
export * from './types';
export * from './constants';
export { errorMessage } from './errors';

export { createAdapter } from './registry';
export type { AdapterConfig } from './registry';

export { POCKET_BLE_PROFILE } from './ble/profile';
export { scanForRecorders, requestBlePermissions } from './ble/scanner';
export type { ScannedRecorder } from './ble/scanner';

export { SIMULATOR_HARDWARE_ID } from './simulator/fixtures';
