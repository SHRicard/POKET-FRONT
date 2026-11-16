import { useSyncExternalStore } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { getThemePreference, resolveColorScheme, subscribeThemePreference } from './theme-preference';

/** Color scheme to render: the user's theme preference, or the system one ("Automático"). */
export function useColorScheme(): 'light' | 'dark' {
  const themePreference = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    getThemePreference,
  );
  return resolveColorScheme(themePreference, useSystemColorScheme());
}
