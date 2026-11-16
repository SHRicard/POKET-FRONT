import { readPreference, writePreference } from '@/shared/lib/preference-storage';

const STORAGE_KEY = 'app_language';

/** Languages the app UI is translated to. The first one is the fallback. */
export const APP_LANGUAGES = ['es', 'en'] as const;
export type AppLanguage = (typeof APP_LANGUAGES)[number];

/** What the user picked in Settings: a fixed language or "follow the phone". */
export type LanguagePreference = AppLanguage | 'system';

const FALLBACK_LANGUAGE: AppLanguage = 'es';

function isAppLanguage(value: string | null | undefined): value is AppLanguage {
  return (APP_LANGUAGES as readonly string[]).includes(value ?? '');
}

function isLanguagePreference(value: string | null): value is LanguagePreference {
  return value === 'system' || isAppLanguage(value);
}

/**
 * Phone locale as reported by the JS engine (Hermes reads the system locale on Android / iOS, the
 * browser reports its language on the web page). Avoids a native dependency just to read one value.
 */
function getDeviceLocale(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return null;
  }
}

/** Phone language if the app supports it, or the fallback. */
export function detectDeviceLanguage(): AppLanguage {
  const languageCode = getDeviceLocale()?.split(/[-_]/)[0]?.toLowerCase();
  return isAppLanguage(languageCode) ? languageCode : FALLBACK_LANGUAGE;
}

function resolveLanguage(preference: LanguagePreference): AppLanguage {
  return preference === 'system' ? detectDeviceLanguage() : preference;
}

type Listener = () => void;

let preference: LanguagePreference = 'system';
let language: AppLanguage = FALLBACK_LANGUAGE;
const listeners = new Set<Listener>();

function apply(next: LanguagePreference) {
  preference = next;
  language = resolveLanguage(next);
  listeners.forEach((listener) => listener());
}

export function getLanguage(): AppLanguage {
  return language;
}

export function getLanguagePreference(): LanguagePreference {
  return preference;
}

export function subscribeLanguage(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Loads the saved preference (or follows the phone). Call once before rendering the app. */
export async function loadLanguagePreference(): Promise<void> {
  const saved = await readPreference(STORAGE_KEY);
  apply(isLanguagePreference(saved) ? saved : 'system');
}

/**
 * Follows the device language without reading or saving a preference. Used by the web page, which
 * has no preference storage.
 */
export function followDeviceLanguage(): void {
  apply('system');
}

/** Changes the app language and remembers the choice on this device. */
export async function setLanguagePreference(next: LanguagePreference): Promise<void> {
  apply(next);
  await writePreference(STORAGE_KEY, next);
}
