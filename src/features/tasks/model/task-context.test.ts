import { describe, expect, it } from '@jest/globals';

import type { ActionItem } from '@/shared/types/api';

import { describeMention, lacksContext } from './task-context';

function task(overrides: Partial<ActionItem> = {}): ActionItem {
  return {
    id: 't1',
    text: 'Send the report',
    is_completed: false,
    origin: 'summary',
    created_at: '2026-11-19T10:00:00.000Z',
    updated_at: '2026-11-19T10:00:00.000Z',
    ...overrides,
  };
}

describe('describeMention', () => {
  it('names the speaker and the moment', () => {
    expect(describeMention({ mentioned_by: 'SPEAKER_0', source_start_sec: 201 })).toBe('Lo dijo Hablante 1 · min 3:21');
    expect(describeMention({ mentioned_by: 'Ana' })).toBe('Lo dijo Ana');
    expect(describeMention({ source_start_sec: 75 })).toBe('Mencionada en el min 1:15');
  });

  it('is null without context', () => {
    expect(describeMention({})).toBeNull();
  });
});

describe('lacksContext', () => {
  it('flags detected tasks without context only', () => {
    expect(lacksContext(task())).toBe(true);
    expect(lacksContext(task({ source_quote: 'I will send it' }))).toBe(false);
    expect(lacksContext(task({ origin: 'manual' }))).toBe(false);
  });
});
