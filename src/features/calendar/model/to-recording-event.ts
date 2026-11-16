import type { RecordingCalendarEvent } from '@/shared/types/api';

import {
  EVENT_ATTENDEE_MAX_LENGTH,
  EVENT_LOCATION_MAX_LENGTH,
  EVENT_MAX_ATTENDEES,
  EVENT_NOTES_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
} from '../constants';
import type { CalendarEventCandidate } from '../types';

export interface EventDetails {
  location: string | null;
  notes: string | null;
  /** Attendee display names (or e-mails when the name is unknown). */
  attendees: readonly string[];
}

const clip = (value: string, max: number) => value.trim().slice(0, max);

function optionalText(value: string | null, max: number): string | null {
  const text = value ? clip(value, max) : '';
  return text.length > 0 ? text : null;
}

/** Builds the event sent to the backend, within the limits it accepts. */
export function toRecordingEvent(event: CalendarEventCandidate, details: EventDetails): RecordingCalendarEvent {
  const attendees = [
    ...new Set(details.attendees.map((name) => clip(name, EVENT_ATTENDEE_MAX_LENGTH)).filter(Boolean)),
  ].slice(0, EVENT_MAX_ATTENDEES);
  return {
    title: clip(event.title, EVENT_TITLE_MAX_LENGTH),
    starts_at: event.start.toISOString(),
    ends_at: event.end.toISOString(),
    location: optionalText(details.location, EVENT_LOCATION_MAX_LENGTH),
    attendees,
    notes: optionalText(details.notes, EVENT_NOTES_MAX_LENGTH),
  };
}
