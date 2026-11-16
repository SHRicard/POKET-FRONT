import type { ActionItem } from '@/shared/types/api';

/** Key of the group that holds the tasks added by hand without a recording. */
export const MANUAL_GROUP_KEY = 'manual';

/** A day in milliseconds, used to tell "due soon" deadlines apart. */
const MS_PER_DAY = 24 * 60 * 60 * 1000;
/** Deadlines closer than this (and not overdue yet) are highlighted as "soon". */
const DUE_SOON_DAYS = 2;

export interface TaskGroup {
  key: string;
  /** Recording the tasks come from; undefined for the manual group. */
  recordingId?: string;
  /** Pending tasks first, then the completed ones. */
  items: ActionItem[];
  pendingCount: number;
  doneCount: number;
}

function latestActivity(items: readonly ActionItem[]): number {
  return items.reduce((latest, item) => Math.max(latest, new Date(item.created_at).getTime()), 0);
}

/**
 * Groups the open and done tasks by the recording they come from. Groups with pending tasks come
 * first (most recent first), fully completed groups after them, and hand-added tasks last.
 */
export function groupTasksByRecording(open: readonly ActionItem[], done: readonly ActionItem[]): TaskGroup[] {
  const byKey = new Map<string, TaskGroup>();
  const add = (item: ActionItem) => {
    const key = item.recording_id ?? MANUAL_GROUP_KEY;
    let group = byKey.get(key);
    if (!group) {
      group = { key, recordingId: item.recording_id, items: [], pendingCount: 0, doneCount: 0 };
      byKey.set(key, group);
    }
    group.items.push(item);
    if (item.is_completed) group.doneCount += 1;
    else group.pendingCount += 1;
  };
  open.forEach(add);
  done.forEach(add);

  return [...byKey.values()].sort((a, b) => {
    const aManual = a.key === MANUAL_GROUP_KEY;
    const bManual = b.key === MANUAL_GROUP_KEY;
    if (aManual !== bManual) return aManual ? 1 : -1;
    const aHasPending = a.pendingCount > 0;
    const bHasPending = b.pendingCount > 0;
    if (aHasPending !== bHasPending) return aHasPending ? -1 : 1;
    return latestActivity(b.items) - latestActivity(a.items);
  });
}

/** Not completed, not overdue, and due within the next `DUE_SOON_DAYS` days. */
export function isDueSoon(item: ActionItem, now: Date = new Date()): boolean {
  if (item.is_completed || item.due_date_time === undefined) return false;
  const remaining = new Date(item.due_date_time).getTime() - now.getTime();
  return remaining >= 0 && remaining <= DUE_SOON_DAYS * MS_PER_DAY;
}

/** Calendar days from `now` to `iso` (0 = today, 1 = tomorrow, negative = past). */
export function daysUntil(iso: string, now: Date = new Date()): number {
  const target = new Date(iso);
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((startOf(target) - startOf(now)) / MS_PER_DAY);
}
