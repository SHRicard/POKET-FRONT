import { Appearance } from 'react-native';

import { readPreference, writePreference } from '@/shared/lib/preference-storage';

/** What the user picked in Settings: follow the system, or a fixed scheme. */
export type ThemePreference = 'system' | 'light' | 'dark';
export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

const STORAGE_KEY = 'app_theme';

function isThemePreference(value: string | null): value is ThemePreference {
  return (THEME_PREFERENCES as readonly string[]).includes(value ?? '');
}

type Listener = () => void;

let preference: ThemePreference = 'system';
const listeners = new Set<Listener>();

function apply(next: ThemePreference) {
  preference = next;
  // Also tell the OS, so keyboards, alerts and the status bar follow the chosen scheme.
  Appearance.setColorScheme(next === 'system' ? 'unspecified' : next);
  listeners.forEach((listener) => listener());
}

export function getThemePreference(): ThemePreference {
  return preference;
}

export function subscribeThemePreference(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Loads the saved preference (default: follow the system). Call once at startup. */
export async function loadThemePreference(): Promise<void> {
  const saved = await readPreference(STORAGE_KEY);
  apply(isThemePreference(saved) ? saved : 'system');
}

/** Changes the theme and remembers the choice on this device. */
export async function setThemePreference(next: ThemePreference): Promise<void> {
  apply(next);
  await writePreference(STORAGE_KEY, next);
}

/** Scheme to render: the saved preference, or the system one when it is "system". */
export function resolveColorScheme(
  themePreference: ThemePreference,
  systemScheme: string | null | undefined,
): 'light' | 'dark' {
  if (themePreference !== 'system') return themePreference;
  return systemScheme === 'dark' ? 'dark' : 'light';
}
