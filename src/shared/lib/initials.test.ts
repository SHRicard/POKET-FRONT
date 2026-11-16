import { describe, expect, it } from '@jest/globals';

import { getInitials } from './initials';

describe('getInitials', () => {
  it('uses the first letter of the first two words', () => {
    expect(getInitials('Ricardo Ramírez López')).toBe('RR');
  });

  it('handles a single name and extra spaces', () => {
    expect(getInitials('  ana  ')).toBe('A');
  });

  it('uses the local part of an email', () => {
    expect(getInitials('useteam@gmail.com')).toBe('U');
  });

  it('returns an empty string for empty input', () => {
    expect(getInitials('')).toBe('');
  });
});
