import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { reportError } from '@/shared/lib/report-error';
import { useColorScheme } from '@/shared/theme';

type NavigationBarModule = typeof import('expo-navigation-bar');

/**
 * `expo-navigation-bar` throws at import time when its native module is missing (an app binary
 * built before the package was added), so it is only loaded when the native side is present.
 */
function loadNavigationBar(): NavigationBarModule | null {
  if (Platform.OS !== 'android' || !requireOptionalNativeModule('ExpoNavigationBar')) return null;
  // A static import would crash on binaries without the native module (see above).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-navigation-bar') as NavigationBarModule;
}

const navigationBar = loadNavigationBar();

/**
 * Keeps the Android navigation buttons readable for the active theme. With `enforceContrast: false`
 * (app.json) the bar is transparent and shows the app background, so only the buttons' color has to
 * follow the scheme: "light" = light buttons, for the dark theme.
 */
export function SystemNavigationBar() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    if (!navigationBar) return;
    try {
      navigationBar.setStyle(colorScheme === 'dark' ? 'light' : 'dark');
    } catch (error) {
      reportError('navigation-bar.style', error);
    }
  }, [colorScheme]);

  return null;
}
