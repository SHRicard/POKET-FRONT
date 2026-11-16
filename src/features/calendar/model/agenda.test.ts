import { describe, expect, it } from '@jest/globals';

import { buildAgenda, type AgendaEvent } from './agenda';

const at = (time: string) => new Date(`2026-11-24T${time}:00.000Z`);

function event(id: string, start: string, end: string, extra: Partial<AgendaEvent> = {}): AgendaEvent {
  return {
    id,
    title: `Event ${id}`,
    start: at(start),
    end: at(end),
    allDay: false,
    cancelled: false,
    location: null,
    attendees: [],
    ...extra,
  };
}

describe('buildAgenda', () => {
  it('sorts the day and marks past, now and upcoming meetings', () => {
    const agenda = buildAgenda(
      [event('late', '17:30', '18:00'), event('daily', '10:00', '10:15'), event('client', '15:00', '16:00')],
      at('15:10'),
    );
    expect(agenda.map((meeting) => [meeting.id, meeting.status])).toEqual([
      ['daily', 'past'],
      ['client', 'now'],
      ['late', 'upcoming'],
    ]);
  });

  it('counts a meeting about to start as "now"', () => {
    expect(buildAgenda([event('a', '15:00', '16:00')], at('14:50'))[0].status).toBe('now');
  });

  it('drops all-day, cancelled, untitled and duplicated meetings', () => {
    const agenda = buildAgenda(
      [
        event('holiday', '00:00', '23:59', { allDay: true }),
        event('cancelled', '11:00', '12:00', { cancelled: true }),
        event('blank', '12:00', '13:00', { title: ' ' }),
        event('one', '15:00', '16:00', { title: 'Sync' }),
        event('two', '15:00', '16:00', { title: 'sync ' }),
      ],
      at('09:00'),
    );
    expect(agenda.map((meeting) => meeting.id)).toEqual(['one']);
  });
});
