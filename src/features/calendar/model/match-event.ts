import { MEETING_EARLY_START_MS } from '../constants';
import type { CalendarEventCandidate } from '../types';

/** True when a recording started at `recordedAt` can belong to the event. */
function isDuring(event: CalendarEventCandidate, recordedAt: number): boolean {
  return event.start.getTime() - MEETING_EARLY_START_MS <= recordedAt && recordedAt < event.end.getTime();
}

/**
 * Picks the meeting a recording was made in: a timed, not cancelled event running when it
 * started (or about to start). With overlapping events the one whose start is closest to the
 * recording wins; all-day events never match (they are holidays, birthdays, out-of-office).
 */
export function pickMeetingEvent(
  events: readonly CalendarEventCandidate[],
  recordedAt: Date,
): CalendarEventCandidate | null {
  const time = recordedAt.getTime();
  let best: CalendarEventCandidate | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const event of events) {
    if (event.allDay || event.cancelled || event.title.trim().length === 0) continue;
    if (!isDuring(event, time)) continue;
    const distance = Math.abs(event.start.getTime() - time);
    if (distance < bestDistance) {
      best = event;
      bestDistance = distance;
    }
  }
  return best;
}
