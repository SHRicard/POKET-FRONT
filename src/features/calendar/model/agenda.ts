import { MEETING_EARLY_START_MS } from '../constants';
import type { CalendarEventCandidate } from '../types';

type AgendaStatus = 'past' | 'now' | 'upcoming';

export interface AgendaEvent extends CalendarEventCandidate {
  location: string | null;
  attendees: string[];
}

export interface AgendaMeeting extends AgendaEvent {
  status: AgendaStatus;
}

function statusAt(event: CalendarEventCandidate, now: number): AgendaStatus {
  if (now >= event.end.getTime()) return 'past';
  // Same window as the recording match: "now" means a recording started now would link to it.
  return now >= event.start.getTime() - MEETING_EARLY_START_MS ? 'now' : 'upcoming';
}

/**
 * The day's meetings in time order: no all-day, cancelled or untitled events, and one entry per
 * meeting when it shows up in two calendars (an invitation seen from two accounts).
 */
export function buildAgenda(events: readonly AgendaEvent[], now: Date): AgendaMeeting[] {
  const seen = new Set<string>();
  const time = now.getTime();
  return events
    .filter((event) => !event.allDay && !event.cancelled && event.title.trim().length > 0)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .filter((event) => {
      const key = `${event.title.trim().toLowerCase()}|${event.start.getTime()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((event) => ({ ...event, status: statusAt(event, time) }));
}
