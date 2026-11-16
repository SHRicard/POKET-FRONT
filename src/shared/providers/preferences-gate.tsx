import { Fragment, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

import { reportError } from '@/shared/lib/report-error';
import { getLanguage, loadLanguagePreference, subscribeLanguage } from '@/shared/strings';
import { loadThemePreference } from '@/shared/theme';

/**
 * Loads the saved per-device preferences (app language and theme) before rendering. When the
 * language changes it remounts the screens so every one (including navigator titles) re-reads
 * `strings`; theme changes need no remount, `useTheme` re-renders by itself.
 */
export function PreferencesGate({ children }: { children: ReactNode }) {
  const [isLoaded, setLoaded] = useState(false);
  const language = useSyncExternalStore(subscribeLanguage, getLanguage, getLanguage);

  useEffect(() => {
    Promise.all([
      loadLanguagePreference().catch((error: unknown) => reportError('language.load', error)),
      loadThemePreference().catch((error: unknown) => reportError('theme.load', error)),
    ]).finally(() => setLoaded(true));
  }, []);

  if (!isLoaded) return null;
  return <Fragment key={language}>{children}</Fragment>;
}
