import { describe, expect, it } from '@jest/globals';

import { EVENT_NOTES_MAX_LENGTH } from '../constants';
import { toRecordingEvent } from './to-recording-event';

const candidate = {
  id: '1',
  title: '  Weekly sync ',
  start: new Date('2026-11-24T15:00:00.000Z'),
  end: new Date('2026-11-24T16:00:00.000Z'),
  allDay: false,
  cancelled: false,
};

describe('toRecordingEvent', () => {
  it('normalizes texts, dates and attendees', () => {
    expect(
      toRecordingEvent(candidate, { location: ' ', notes: null, attendees: ['Ana', ' Juan ', '', 'Ana'] }),
    ).toEqual({
      title: 'Weekly sync',
      starts_at: '2026-11-24T15:00:00.000Z',
      ends_at: '2026-11-24T16:00:00.000Z',
      location: null,
      attendees: ['Ana', 'Juan'],
      notes: null,
    });
  });

  it('cuts long descriptions to the backend limit', () => {
    const notes = 'x'.repeat(EVENT_NOTES_MAX_LENGTH + 50);
    expect(toRecordingEvent(candidate, { location: null, notes, attendees: [] }).notes).toHaveLength(
      EVENT_NOTES_MAX_LENGTH,
    );
  });
});
