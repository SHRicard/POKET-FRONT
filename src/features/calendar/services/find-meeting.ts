import { reportError } from '@/shared/lib/report-error';
import { selectCurrentUser, store } from '@/shared/store';
import type { RecordingCalendarEvent } from '@/shared/types/api';

import { calendarIdsForAccounts } from '../model/accounts';
import { resolveAccounts } from '../model/preference';
import { toRecordingEvent } from '../model/to-recording-event';
import { loadCalendarPreference } from './calendar-preference-store';
import { findMeetingAt, getCalendarAccess, listDeviceCalendars } from './device-calendar';

export type MeetingLookup =
  | { kind: 'found'; event: RecordingCalendarEvent }
  | { kind: 'not_found' }
  /** The integration is off on this phone, or the calendar permission was taken away. */
  | { kind: 'disabled' };

/** Looks for the meeting a recording (started at `recordedAt`, ISO-8601) was made in. */
export async function lookUpMeeting(recordedAt: string): Promise<MeetingLookup> {
  const preference = await loadCalendarPreference();
  if (!preference.enabled || (await getCalendarAccess()) !== 'granted') return { kind: 'disabled' };

  const accounts = resolveAccounts(preference, selectCurrentUser(store.getState())?.email);
  const calendarIds = calendarIdsForAccounts(await listDeviceCalendars(), accounts);
  const found = await findMeetingAt(new Date(recordedAt), calendarIds);
  return found ? { kind: 'found', event: toRecordingEvent(found.event, found.details) } : { kind: 'not_found' };
}

/**
 * Same lookup for the upload flow: never fails (a calendar problem must not block an upload),
 * it just leaves the recording without a meeting.
 */
export async function findMeetingForRecording(recordedAt: string): Promise<RecordingCalendarEvent | null> {
  try {
    const result = await lookUpMeeting(recordedAt);
    return result.kind === 'found' ? result.event : null;
  } catch (error) {
    reportError('calendar.find_meeting', error);
    return null;
  }
}
