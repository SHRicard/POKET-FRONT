const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

/** A recording started this long before a meeting still belongs to it (people press record early). */
export const MEETING_EARLY_START_MS = 15 * MINUTE_MS;
/** How far back to look for meetings already running when the recording started. */
export const MEETING_LOOKBACK_MS = 12 * HOUR_MS;

/** Limits accepted by the backend for a linked event. */
export const EVENT_TITLE_MAX_LENGTH = 200;
export const EVENT_LOCATION_MAX_LENGTH = 300;
export const EVENT_NOTES_MAX_LENGTH = 2000;
export const EVENT_ATTENDEE_MAX_LENGTH = 120;
export const EVENT_MAX_ATTENDEES = 50;

/** Per-device preference: calendar ids are local to the phone, so it is not a profile setting. */
export const CALENDAR_PREFERENCE_KEY = 'calendar_link_preference';
