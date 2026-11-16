import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { en } from './en';
import { es } from './es';
import { getLanguage, loadLanguagePreference, setLanguagePreference, strings } from './index';
import { detectDeviceLanguage } from './language';

// `jest.mock` calls are hoisted above the imports by babel-jest.

let mockLocale = 'es-ES';
jest.mock('@/shared/lib/preference-storage', () => {
  const saved = new Map<string, string>();
  return {
    readPreference: async (key: string) => saved.get(key) ?? null,
    writePreference: async (key: string, value: string) => {
      saved.set(key, value);
    },
  };
});

jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(
  () =>
    ({
      resolvedOptions: () => ({ locale: mockLocale }),
    }) as unknown as Intl.DateTimeFormat,
);

function keyPaths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key));
}

describe('app language', () => {
  beforeEach(() => {
    mockLocale = 'es-ES';
  });

  it('follows the phone language when the app supports it', () => {
    mockLocale = 'en-US';
    expect(detectDeviceLanguage()).toBe('en');
  });

  it('falls back to Spanish when the phone language is not supported', () => {
    mockLocale = 'ja-JP';
    expect(detectDeviceLanguage()).toBe('es');
  });

  it('uses the phone language when nothing was saved', async () => {
    mockLocale = 'en-GB';
    await loadLanguagePreference();
    expect(getLanguage()).toBe('en');
    expect(strings.tabs.recordings).toBe('Recordings');
  });

  it('switches every text when the language changes', async () => {
    await setLanguagePreference('es');
    expect(strings.tabs.recordings).toBe('Grabaciones');
    await setLanguagePreference('en');
    expect(strings.common.cancel).toBe('Cancel');
  });

  it('remembers the saved choice over the phone language', async () => {
    await setLanguagePreference('es');
    mockLocale = 'en-US';
    await loadLanguagePreference();
    expect(getLanguage()).toBe('es');
  });
});

describe('dictionaries', () => {
  it('English has exactly the same keys as Spanish', () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(es).sort());
  });

  it('shows diarization labels as numbered speakers', () => {
    expect(es.transcript.speakerFallback('SPEAKER_0')).toBe('Hablante 1');
    expect(en.transcript.speakerFallback('speaker 2')).toBe('Speaker 3');
    expect(es.transcript.speakerFallback('Ana_Maria')).toBe('Ana Maria');
  });
});
