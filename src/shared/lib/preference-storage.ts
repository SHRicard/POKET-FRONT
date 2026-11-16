import * as SecureStore from 'expo-secure-store';

/** Small per-device preferences (app language, theme...). Values are short strings. */
export function readPreference(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

export function writePreference(key: string, value: string): Promise<void> {
  return SecureStore.setItemAsync(key, value);
}
