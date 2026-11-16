import { describe, expect, it } from '@jest/globals';

import type { CalendarEventCandidate } from '../types';
import { pickMeetingEvent } from './match-event';

const at = (time: string) => new Date(`2026-11-24T${time}:00.000Z`);

function event(id: string, start: string, end: string, extra: Partial<CalendarEventCandidate> = {}): CalendarEventCandidate {
  return { id, title: `Event ${id}`, start: at(start), end: at(end), allDay: false, cancelled: false, ...extra };
}

describe('pickMeetingEvent', () => {
  it('matches the event running when the recording started', () => {
    expect(pickMeetingEvent([event('a', '15:00', '16:00')], at('15:20'))?.id).toBe('a');
  });

  it('accepts a recording started a few minutes before the meeting', () => {
    expect(pickMeetingEvent([event('a', '15:00', '16:00')], at('14:50'))?.id).toBe('a');
  });

  it('rejects recordings too early, or at / after the end', () => {
    const events = [event('a', '15:00', '16:00')];
    expect(pickMeetingEvent(events, at('14:40'))).toBeNull();
    expect(pickMeetingEvent(events, at('16:00'))).toBeNull();
  });

  it('prefers the overlapping event whose start is closest', () => {
    const events = [event('long', '09:00', '18:00'), event('meeting', '15:00', '15:30')];
    expect(pickMeetingEvent(events, at('15:02'))?.id).toBe('meeting');
  });

  it('ignores all-day, cancelled and untitled events', () => {
    const events = [
      event('all-day', '00:00', '23:59', { allDay: true }),
      event('cancelled', '15:00', '16:00', { cancelled: true }),
      event('untitled', '15:00', '16:00', { title: '  ' }),
    ];
    expect(pickMeetingEvent(events, at('15:10'))).toBeNull();
  });
});
