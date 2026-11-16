import {
  CalendarType,
  EntityTypes,
  EventStatus,
  getCalendarPermissions,
  getCalendars,
  listEvents,
  requestCalendarPermissions,
  type ExpoCalendar,
  type ExpoCalendarEvent,
} from 'expo-calendar';

import { reportError } from '@/shared/lib/report-error';

import { MEETING_EARLY_START_MS, MEETING_LOOKBACK_MS } from '../constants';
import { buildAgenda, type AgendaMeeting } from '../model/agenda';
import { pickMeetingEvent } from '../model/match-event';
import type { EventDetails } from '../model/to-recording-event';
import type { CalendarAccess, CalendarEventCandidate, DeviceCalendar } from '../types';

/** Read-only access to the calendars synced on the phone (Google, Outlook / Exchange, iCloud...). */

function toAccess(response: { granted: boolean; canAskAgain: boolean }): CalendarAccess {
  if (response.granted) return 'granted';
  return response.canAskAgain ? 'undetermined' : 'denied';
}

export async function getCalendarAccess(): Promise<CalendarAccess> {
  return toAccess(await getCalendarPermissions());
}

export async function requestCalendarAccess(): Promise<CalendarAccess> {
  return toAccess(await requestCalendarPermissions());
}

const NOT_MEETING_CALENDAR_TYPES: readonly (CalendarType | undefined)[] = [
  CalendarType.SUBSCRIBED,
  CalendarType.BIRTHDAYS,
];

function isMainCalendar(calendar: ExpoCalendar): boolean {
  // Android reports the primary calendar of each account; iOS only reports the calendar type.
  if (calendar.isPrimary !== undefined) return calendar.isPrimary;
  return !NOT_MEETING_CALENDAR_TYPES.includes(calendar.type);
}

export async function listDeviceCalendars(): Promise<DeviceCalendar[]> {
  // The entity type keeps iOS from also asking for the reminders permission.
  const calendars = await getCalendars(EntityTypes.EVENT);
  return calendars
    .map((calendar) => ({
      id: calendar.id,
      title: calendar.title,
      account: calendar.ownerAccount ?? calendar.source?.name ?? null,
      color: calendar.color ?? null,
      isMain: isMainCalendar(calendar),
    }))
    .sort((a, b) => (a.account ?? '').localeCompare(b.account ?? '') || a.title.localeCompare(b.title));
}

function toCandidate(event: ExpoCalendarEvent): CalendarEventCandidate {
  return {
    id: event.id,
    title: event.title ?? '',
    start: new Date(event.startDate),
    end: new Date(event.endDate),
    allDay: event.allDay,
    cancelled: event.status === EventStatus.CANCELED,
  };
}

async function readAttendees(event: ExpoCalendarEvent): Promise<string[]> {
  try {
    const attendees = await event.getAttendees();
    return attendees.map((attendee) => attendee.name?.trim() || attendee.email?.trim() || '');
  } catch (error) {
    // Some accounts do not expose attendees: the event is still useful without them.
    reportError('calendar.attendees', error);
    return [];
  }
}

/** Bounds the attendee reads of a busy day (one native call per meeting). */
const MAX_AGENDA_MEETINGS = 15;

/** The meetings of the local day of `now` in the given calendars, with their attendees. */
export async function listDayMeetings(calendarIds: readonly string[], now: Date): Promise<AgendaMeeting[]> {
  if (calendarIds.length === 0) return [];
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const events = await listEvents([...calendarIds], dayStart, dayEnd);
  const byId = new Map(events.map((event) => [event.id, event]));
  const agenda = buildAgenda(
    events.map((event) => ({ ...toCandidate(event), location: event.location, attendees: [] })),
    now,
  ).slice(0, MAX_AGENDA_MEETINGS);
  return Promise.all(
    agenda.map(async (meeting) => {
      const source = byId.get(meeting.id);
      const attendees = source ? (await readAttendees(source)).filter(Boolean) : [];
      return { ...meeting, attendees };
    }),
  );
}

export interface FoundMeeting {
  event: CalendarEventCandidate;
  details: EventDetails;
}

/** The meeting running at `recordedAt` in the given calendars, if any. */
export async function findMeetingAt(recordedAt: Date, calendarIds: readonly string[]): Promise<FoundMeeting | null> {
  if (calendarIds.length === 0) return null;

  const time = recordedAt.getTime();
  const events = await listEvents(
    [...calendarIds],
    new Date(time - MEETING_LOOKBACK_MS),
    new Date(time + MEETING_EARLY_START_MS),
  );
  const candidates = events.map((event) => ({ source: event, candidate: toCandidate(event) }));
  const picked = pickMeetingEvent(
    candidates.map((item) => item.candidate),
    recordedAt,
  );
  const match = picked && candidates.find((item) => item.candidate === picked);
  if (!match) return null;

  return {
    event: match.candidate,
    details: {
      location: match.source.location,
      notes: match.source.notes,
      attendees: await readAttendees(match.source),
    },
  };
}
