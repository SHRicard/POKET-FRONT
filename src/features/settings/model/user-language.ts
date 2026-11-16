import { reportError } from '@/shared/lib/report-error';
import { APP_LANGUAGES, getLanguagePreference, setLanguagePreference } from '@/shared/strings';
import type { UserLanguage } from '@/shared/types/api';

export function isUserLanguage(value: string | undefined): value is UserLanguage {
  return (APP_LANGUAGES as readonly string[]).includes(value ?? '');
}

/** Switches the app UI to the profile language (no-op when it already is). */
export function applyLanguageToApp(language: UserLanguage): void {
  if (getLanguagePreference() === language) return;
  setLanguagePreference(language).catch((error: unknown) => reportError('language.save', error));
}
