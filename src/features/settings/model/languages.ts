import { strings } from '@/shared/strings';

/** Value used by the backend for "detect / inherit the language". */
export const AUTO_LANGUAGE = 'auto';

/** ISO 639-1 codes offered in the language pickers. */
export const LANGUAGE_CODES = [AUTO_LANGUAGE, 'es', 'en', 'pt', 'fr', 'de', 'it'] as const;

export function languageLabel(code: string, autoLabel: string = strings.languages.auto): string {
  if (code === AUTO_LANGUAGE) return autoLabel;
  const labels: Record<string, string> = strings.languages;
  return labels[code] ?? code.toUpperCase();
}
