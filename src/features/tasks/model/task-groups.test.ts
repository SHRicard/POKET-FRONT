import { describe, expect, it } from '@jest/globals';

import type { ActionItem } from '@/shared/types/api';

import { daysUntil, groupTasksByRecording, isDueSoon, MANUAL_GROUP_KEY } from './task-groups';

function task(id: string, overrides: Partial<ActionItem> = {}): ActionItem {
  return {
    id,
    text: `Task ${id}`,
    is_completed: false,
    origin: 'summary',
    created_at: '2026-11-19T10:00:00.000Z',
    updated_at: '2026-11-19T10:00:00.000Z',
    ...overrides,
  };
}

describe('groupTasksByRecording', () => {
  it('groups by recording with pending tasks before completed ones', () => {
    const groups = groupTasksByRecording(
      [task('a', { recording_id: 'r1' })],
      [task('b', { recording_id: 'r1', is_completed: true })],
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ key: 'r1', recordingId: 'r1', pendingCount: 1, doneCount: 1 });
    expect(groups[0]?.items.map((item) => item.id)).toEqual(['a', 'b']);
  });

  it('puts groups with pending tasks first, newest first, and manual tasks last', () => {
    const groups = groupTasksByRecording(
      [
        task('manual'),
        task('old', { recording_id: 'r-old', created_at: '2026-11-10T10:00:00.000Z' }),
        task('new', { recording_id: 'r-new', created_at: '2026-11-19T10:00:00.000Z' }),
      ],
      [task('done', { recording_id: 'r-done', is_completed: true, created_at: '2026-11-20T10:00:00.000Z' })],
    );
    expect(groups.map((group) => group.key)).toEqual(['r-new', 'r-old', 'r-done', MANUAL_GROUP_KEY]);
  });

  it('returns no groups when there are no tasks', () => {
    expect(groupTasksByRecording([], [])).toEqual([]);
  });
});

describe('isDueSoon', () => {
  const now = new Date('2026-11-20T12:00:00.000Z');

  it('is true for deadlines within the next two days', () => {
    expect(isDueSoon(task('a', { due_date_time: '2026-11-21T12:00:00.000Z' }), now)).toBe(true);
  });

  it('is false for overdue, far, completed or undated tasks', () => {
    expect(isDueSoon(task('a', { due_date_time: '2026-11-19T12:00:00.000Z' }), now)).toBe(false);
    expect(isDueSoon(task('b', { due_date_time: '2026-11-30T12:00:00.000Z' }), now)).toBe(false);
    expect(
      isDueSoon(task('c', { due_date_time: '2026-11-21T12:00:00.000Z', is_completed: true }), now),
    ).toBe(false);
    expect(isDueSoon(task('d'), now)).toBe(false);
  });
});

describe('daysUntil', () => {
  it('counts calendar days', () => {
    const now = new Date(2026, 10, 20, 23, 0);
    expect(daysUntil(new Date(2026, 10, 20, 1, 0).toISOString(), now)).toBe(0);
    expect(daysUntil(new Date(2026, 10, 21, 0, 30).toISOString(), now)).toBe(1);
    expect(daysUntil(new Date(2026, 10, 19, 12, 0).toISOString(), now)).toBe(-1);
  });
});
