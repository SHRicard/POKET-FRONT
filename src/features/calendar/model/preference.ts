import type { CalendarPreference } from '../types';

export const DEFAULT_CALENDAR_PREFERENCE: CalendarPreference = { enabled: false, accounts: null };

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Reads the stored preference; anything unreadable falls back to "off". */
export function parseCalendarPreference(raw: string | null): CalendarPreference {
  if (!raw) return DEFAULT_CALENDAR_PREFERENCE;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return DEFAULT_CALENDAR_PREFERENCE;
    const { enabled, accounts } = value as Record<string, unknown>;
    return { enabled: enabled === true, accounts: isStringArray(accounts) ? accounts : null };
  } catch {
    return DEFAULT_CALENDAR_PREFERENCE;
  }
}

export function serializeCalendarPreference(preference: CalendarPreference): string {
  return JSON.stringify(preference);
}

/** Calendar accounts are e-mails: compared without case or surrounding spaces. */
export function sameAccount(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Accounts to check: the chosen ones, or the profile e-mail until the user chooses. */
export function resolveAccounts(preference: CalendarPreference, profileEmail: string | null | undefined): string[] {
  if (preference.accounts) return preference.accounts;
  return profileEmail ? [profileEmail] : [];
}

export function addAccount(
  preference: CalendarPreference,
  profileEmail: string | null | undefined,
  account: string,
): CalendarPreference {
  const current = resolveAccounts(preference, profileEmail);
  if (current.some((item) => sameAccount(item, account))) return preference;
  return { ...preference, accounts: [...current, account] };
}

export function removeAccount(
  preference: CalendarPreference,
  profileEmail: string | null | undefined,
  account: string,
): CalendarPreference {
  const accounts = resolveAccounts(preference, profileEmail).filter((item) => !sameAccount(item, account));
  return { ...preference, accounts };
}
