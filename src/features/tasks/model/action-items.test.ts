import { describe, expect, it } from '@jest/globals';

import type { ActionItem } from '@/shared/types/api';

import { isOverdue, isPendingItem, matchesFilter, removeFromList, upsertInList } from './action-items';

function item(overrides: Partial<ActionItem> = {}): ActionItem {
  return {
    id: 'a1',
    text: 'Send the report',
    is_completed: false,
    origin: 'manual',
    created_at: '2026-11-14T10:00:00.000Z',
    updated_at: '2026-11-14T10:00:00.000Z',
    ...overrides,
  };
}

describe('matchesFilter', () => {
  it('filters by status and recording', () => {
    expect(matchesFilter(item(), { status: 'open' })).toBe(true);
    expect(matchesFilter(item(), { status: 'done' })).toBe(false);
    expect(matchesFilter(item({ is_completed: true }), { status: 'done' })).toBe(true);
    expect(matchesFilter(item({ recording_id: 'r1' }), { recording_id: 'r1' })).toBe(true);
    expect(matchesFilter(item({ recording_id: 'r2' }), { recording_id: 'r1' })).toBe(false);
    expect(matchesFilter(item(), {})).toBe(true);
  });
});

describe('upsertInList', () => {
  it('adds a new matching item at the top', () => {
    const list = [item({ id: 'old' })];
    upsertInList(list, item({ id: 'new' }), { status: 'open' });
    expect(list.map((entry) => entry.id)).toEqual(['new', 'old']);
  });

  it('replaces an existing item in place', () => {
    const list = [item({ id: 'a1' }), item({ id: 'a2' })];
    upsertInList(list, item({ id: 'a2', text: 'Edited' }), { status: 'open' });
    expect(list.map((entry) => entry.text)).toEqual(['Send the report', 'Edited']);
  });

  it('moves a completed item out of the open list and into the done list', () => {
    const open = [item()];
    const done: ActionItem[] = [];
    const completed = item({ is_completed: true });
    upsertInList(open, completed, { status: 'open' });
    upsertInList(done, completed, { status: 'done' });
    expect(open).toEqual([]);
    expect(done).toEqual([completed]);
  });

  it('ignores items that do not belong to the list', () => {
    const list: ActionItem[] = [];
    upsertInList(list, item({ recording_id: 'other' }), { recording_id: 'r1' });
    expect(list).toEqual([]);
  });
});

describe('helpers', () => {
  it('removes by id', () => {
    const list = [item({ id: 'a1' }), item({ id: 'a2' })];
    removeFromList(list, 'a1');
    expect(list.map((entry) => entry.id)).toEqual(['a2']);
  });

  it('detects optimistic items that are still unconfirmed', () => {
    expect(isPendingItem(item({ id: 'tmp_1', client_temp_id: 'tmp_1' }))).toBe(true);
    expect(isPendingItem(item({ id: 'a1', client_temp_id: 'tmp_1' }))).toBe(false);
    expect(isPendingItem(item())).toBe(false);
  });

  it('flags open tasks past their due date', () => {
    const now = new Date('2026-11-16T12:00:00.000Z');
    expect(isOverdue(item({ due_date_time: '2026-11-15T09:00:00.000Z' }), now)).toBe(true);
    expect(isOverdue(item({ due_date_time: '2026-11-17T09:00:00.000Z' }), now)).toBe(false);
    expect(isOverdue(item({ due_date_time: '2026-11-15T09:00:00.000Z', is_completed: true }), now)).toBe(false);
    expect(isOverdue(item(), now)).toBe(false);
  });
});
