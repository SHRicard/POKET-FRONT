import { describe, expect, it } from '@jest/globals';

import {
  addAccount,
  DEFAULT_CALENDAR_PREFERENCE,
  parseCalendarPreference,
  removeAccount,
  resolveAccounts,
  serializeCalendarPreference,
} from './preference';

const PROFILE = 'me@company.com';

describe('calendar preference', () => {
  it('round-trips through storage', () => {
    const preference = { enabled: true, accounts: ['me@company.com'] };
    expect(parseCalendarPreference(serializeCalendarPreference(preference))).toEqual(preference);
  });

  it('falls back to off for missing, corrupted or old values', () => {
    expect(parseCalendarPreference(null)).toEqual(DEFAULT_CALENDAR_PREFERENCE);
    expect(parseCalendarPreference('{not json')).toEqual(DEFAULT_CALENDAR_PREFERENCE);
    expect(parseCalendarPreference('{"enabled":true,"calendarIds":["1"]}')).toEqual({ enabled: true, accounts: null });
  });

  it('uses the profile e-mail until the user chooses', () => {
    expect(resolveAccounts(DEFAULT_CALENDAR_PREFERENCE, PROFILE)).toEqual([PROFILE]);
    expect(resolveAccounts(DEFAULT_CALENDAR_PREFERENCE, null)).toEqual([]);
  });

  it('adds an account once (case-insensitive) and removes it', () => {
    const added = addAccount(DEFAULT_CALENDAR_PREFERENCE, PROFILE, 'me@gmail.com');
    expect(added.accounts).toEqual([PROFILE, 'me@gmail.com']);
    expect(addAccount(added, PROFILE, 'ME@gmail.com')).toBe(added);

    const removed = removeAccount(added, PROFILE, 'Me@Company.com');
    expect(removed.accounts).toEqual(['me@gmail.com']);
  });
});
