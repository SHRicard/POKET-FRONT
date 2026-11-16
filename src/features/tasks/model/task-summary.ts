import type { ActionItem } from '@/shared/types/api';

import { isOverdue } from './action-items';
import { daysUntil, isDueSoon } from './task-groups';

/** Filters of the Tareas tab (the tiles under the progress card). */
export type TaskFilter = 'open' | 'soon' | 'done';

export interface TaskSummary {
  total: number;
  done: number;
  pending: number;
  /** Pending tasks that are overdue or due within the next two days. */
  soon: number;
  /** Pending tasks due today or already overdue. */
  dueToday: number;
}

/** Pending and overdue, or due within the next two days. */
function needsAttention(item: ActionItem, now: Date = new Date()): boolean {
  return !item.is_completed && (isOverdue(item, now) || isDueSoon(item, now));
}

export function matchesTaskFilter(item: ActionItem, filter: TaskFilter, now: Date = new Date()): boolean {
  if (filter === 'done') return item.is_completed;
  if (filter === 'soon') return needsAttention(item, now);
  return !item.is_completed;
}

/** Counters of the progress card and the filter tiles. */
export function summarizeTasks(open: readonly ActionItem[], done: readonly ActionItem[], now: Date = new Date()): TaskSummary {
  const pendingItems = [...open, ...done].filter((item) => !item.is_completed);
  const doneCount = open.length + done.length - pendingItems.length;
  return {
    total: open.length + done.length,
    done: doneCount,
    pending: pendingItems.length,
    soon: pendingItems.filter((item) => needsAttention(item, now)).length,
    dueToday: pendingItems.filter(
      (item) => item.due_date_time !== undefined && daysUntil(item.due_date_time, now) <= 0,
    ).length,
  };
}
