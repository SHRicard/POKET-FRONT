import type { ActionItem, ActionItemsFilter } from '@/shared/types/api';

/** Whether an item belongs in the list described by `filter`. */
export function matchesFilter(item: ActionItem, filter: ActionItemsFilter): boolean {
  if (filter.status === 'open' && item.is_completed) return false;
  if (filter.status === 'done' && !item.is_completed) return false;
  if (filter.recording_id !== undefined && item.recording_id !== filter.recording_id) return false;
  return true;
}

/**
 * Inserts, replaces or removes `item` in a cached list so the list keeps honoring its filter
 * (e.g. completing a task moves it from the "open" list to the "done" list).
 */
export function upsertInList(list: ActionItem[], item: ActionItem, filter: ActionItemsFilter): void {
  const index = list.findIndex((candidate) => candidate.id === item.id);
  const belongs = matchesFilter(item, filter);
  if (index >= 0 && belongs) list[index] = item;
  else if (index >= 0) list.splice(index, 1);
  else if (belongs) list.unshift(item);
}

export function removeFromList(list: ActionItem[], id: string): void {
  const index = list.findIndex((candidate) => candidate.id === id);
  if (index >= 0) list.splice(index, 1);
}

/** Item created optimistically that the backend has not confirmed yet. */
export function isPendingItem(item: ActionItem): boolean {
  return item.client_temp_id !== undefined && item.id === item.client_temp_id;
}

export function isOverdue(item: ActionItem, now: Date = new Date()): boolean {
  return (
    !item.is_completed &&
    item.due_date_time !== undefined &&
    new Date(item.due_date_time).getTime() < now.getTime()
  );
}
