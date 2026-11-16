import { DarkTheme, DefaultTheme, ThemeProvider, type Theme as NavigationTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

import { reportError } from '@/shared/lib/report-error';
import {
  hydrateSession,
  selectIsAuthenticated,
  selectIsHydrating,
  store,
  useAppDispatch,
  useAppSelector,
} from '@/shared/store';
import { useColorScheme, useTheme } from '@/shared/theme';
import { DialogHost, LaunchScreen } from '@/shared/ui';

import { PreferencesGate } from './preferences-gate';
import { SystemNavigationBar } from './system-navigation-bar';

// Keep the native splash screen up until the persisted session has been read.
SplashScreen.preventAutoHideAsync().catch((error: unknown) => reportError('splash.prevent-hide', error));

function useNavigationTheme(): NavigationTheme {
  const theme = useTheme();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.accent,
      background: theme.background,
      card: theme.background,
      text: theme.text,
      border: theme.border,
      notification: theme.danger,
    },
  };
}

/** Minimum time the launch screen stays up, so the logo is seen instead of flashing by. */
const LAUNCH_MIN_DURATION_MS = 1200;

/**
 * True for `LAUNCH_MIN_DURATION_MS` right after the user signs in (not when a saved session is
 * restored at startup), while the app swaps the auth screens for the tabs and loads the first data.
 */
function useSignInTransition(): boolean {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isHydrating = useAppSelector(selectIsHydrating);
  const [previous, setPrevious] = useState({ isAuthenticated, isHydrating });
  const [isActive, setActive] = useState(false);

  // Adjust state during render when the session changes (no extra effect pass).
  if (previous.isAuthenticated !== isAuthenticated || previous.isHydrating !== isHydrating) {
    setPrevious({ isAuthenticated, isHydrating });
    const signedIn = !previous.isHydrating && !previous.isAuthenticated && isAuthenticated;
    if (signedIn) setActive(true);
  }

  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(() => setActive(false), LAUNCH_MIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isActive]);

  return isActive;
}

/**
 * Restores the session from secure storage. Meanwhile (and for at least `LAUNCH_MIN_DURATION_MS`)
 * the in-app launch screen covers the app; it replaces the native splash as soon as JS is running.
 * The same screen covers the hand-off right after signing in, so it never shows a blank screen.
 */
function SessionGate({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const isHydrating = useAppSelector(selectIsHydrating);
  const [isMinDurationOver, setMinDurationOver] = useState(false);
  const isSigningIn = useSignInTransition();

  useEffect(() => {
    void dispatch(hydrateSession());
    SplashScreen.hide();
    const timer = setTimeout(() => setMinDurationOver(true), LAUNCH_MIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, [dispatch]);

  return (
    <>
      {!isHydrating && children}
      {(isHydrating || !isMinDurationOver || isSigningIn) && <LaunchScreen />}
    </>
  );
}

function ThemedNavigation({ children }: { children: ReactNode }) {
  // Explicit (not "auto"): "auto" follows the system, not the theme picked in Settings.
  const statusBarStyle = useColorScheme() === 'dark' ? 'light' : 'dark';
  return (
    <ThemeProvider value={useNavigationTheme()}>
      <StatusBar style={statusBarStyle} />
      <SystemNavigationBar />
      {children}
    </ThemeProvider>
  );
}

/** App-wide providers: Redux store, gestures, safe area, navigation theme and session restore. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <ThemedNavigation>
            <SessionGate>
              <PreferencesGate>{children}</PreferencesGate>
            </SessionGate>
            <DialogHost />
          </ThemedNavigation>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
