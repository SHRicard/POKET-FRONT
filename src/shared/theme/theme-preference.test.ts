import { describe, expect, it } from '@jest/globals';

import { resolveColorScheme } from './theme-preference';

describe('resolveColorScheme', () => {
  it('follows the system when the preference is "system"', () => {
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', 'light')).toBe('light');
  });

  it('defaults to light when the system does not report a scheme', () => {
    expect(resolveColorScheme('system', null)).toBe('light');
  });

  it('a fixed preference wins over the system', () => {
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
    expect(resolveColorScheme('light', 'dark')).toBe('light');
  });
});
