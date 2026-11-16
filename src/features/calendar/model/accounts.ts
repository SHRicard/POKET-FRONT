import type { DeviceCalendar } from '../types';
import { sameAccount } from './preference';

/** Accounts of the phone that have a main calendar (where their meetings are), alphabetically. */
export function listCalendarAccounts(calendars: readonly DeviceCalendar[]): string[] {
  const accounts: string[] = [];
  for (const calendar of calendars) {
    const account = calendar.account;
    if (!calendar.isMain || !account || accounts.some((item) => sameAccount(item, account))) continue;
    accounts.push(account);
  }
  return accounts.sort((a, b) => a.localeCompare(b));
}

/**
 * Calendars read for the chosen accounts: only each account's main calendar, never its holidays,
 * birthdays or subscribed calendars.
 */
export function calendarIdsForAccounts(calendars: readonly DeviceCalendar[], accounts: readonly string[]): string[] {
  return calendars
    .filter((calendar) => {
      const account = calendar.account;
      return calendar.isMain && account !== null && accounts.some((item) => sameAccount(item, account));
    })
    .map((calendar) => calendar.id);
}
