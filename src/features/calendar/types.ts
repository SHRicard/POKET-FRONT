/** A calendar of the phone (Google, Outlook / Exchange, iCloud... accounts synced on it). */
export interface DeviceCalendar {
  id: string;
  title: string;
  /** Account it belongs to (e.g. the Google e-mail), when known. */
  account: string | null;
  color: string | null;
  /**
   * Main calendar of an account (Android: the account's primary calendar; iOS: an account
   * calendar that is not a subscription or birthdays). Holidays, birthdays and subscribed
   * calendars are not, so they start unselected.
   */
  isMain: boolean;
}

/** Event read from the phone calendar, already normalized. */
export interface CalendarEventCandidate {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  cancelled: boolean;
}

export type CalendarAccess = 'granted' | 'undetermined' | 'denied' | 'unavailable';

export interface CalendarPreference {
  enabled: boolean;
  /**
   * Accounts (e-mails) whose main calendar is checked. `null` means the user did not choose yet:
   * the e-mail of their profile is used.
   */
  accounts: string[] | null;
}
