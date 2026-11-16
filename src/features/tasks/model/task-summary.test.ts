import { describe, expect, it } from '@jest/globals';

import type { ActionItem } from '@/shared/types/api';

import { matchesTaskFilter, summarizeTasks } from './task-summary';

const NOW = new Date('2026-11-20T12:00:00');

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

const overdue = task('overdue', { due_date_time: new Date('2026-11-19T09:00:00').toISOString() });
const today = task('today', { due_date_time: new Date('2026-11-20T18:00:00').toISOString() });
const nextWeek = task('next-week', { due_date_time: new Date('2026-11-27T09:00:00').toISOString() });
const noDate = task('no-date');
const done = task('done', { is_completed: true, due_date_time: new Date('2026-11-18T09:00:00').toISOString() });

describe('summarizeTasks', () => {
  it('counts done, pending, due soon and due today', () => {
    expect(summarizeTasks([overdue, today, nextWeek, noDate], [done], NOW)).toEqual({
      total: 5,
      done: 1,
      pending: 4,
      soon: 2,
      dueToday: 2,
    });
  });

  it('is all zeros without tasks', () => {
    expect(summarizeTasks([], [], NOW)).toEqual({ total: 0, done: 0, pending: 0, soon: 0, dueToday: 0 });
  });
});

describe('matchesTaskFilter', () => {
  it('splits pending, due soon and done tasks', () => {
    const all = [overdue, today, nextWeek, noDate, done];
    const ids = (filter: 'open' | 'soon' | 'done') =>
      all.filter((item) => matchesTaskFilter(item, filter, NOW)).map((item) => item.id);
    expect(ids('open')).toEqual(['overdue', 'today', 'next-week', 'no-date']);
    expect(ids('soon')).toEqual(['overdue', 'today']);
    expect(ids('done')).toEqual(['done']);
  });
});
