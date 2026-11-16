import { en } from './en';
import { es, type Strings } from './es';
import { getLanguage } from './language';

export {
  APP_LANGUAGES,
  followDeviceLanguage,
  getLanguage,
  getLanguagePreference,
  loadLanguagePreference,
  setLanguagePreference,
  subscribeLanguage,
  type AppLanguage,
} from './language';
export type { Strings } from './es';

const DICTIONARIES: Record<ReturnType<typeof getLanguage>, Strings> = { es, en };

/**
 * User-facing copy in the current app language. Screens and components must read their text from
 * here; do not hard-code UI strings elsewhere.
 *
 * Each property access reads the active dictionary, so `strings.x.y` always returns the current
 * language. Do not copy texts into module-level constants: they would not follow a language change.
 */
export const strings: Strings = new Proxy({} as Strings, {
  get: (_target, key) => DICTIONARIES[getLanguage()][key as keyof Strings],
});
