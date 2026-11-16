import { toDateInputValue } from '@/shared/lib/format';
import { strings } from '@/shared/strings';

const DAYS_PER_WEEK = 7;

export interface DueDatePreset {
  label: string;
  /** `YYYY-MM-DD`, or `""` for "no due date". */
  value: string;
}

function daysFromNow(days: number, now: Date): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return toDateInputValue(date);
}

/** Quick choices offered by the task editor next to the manual date field. */
export function dueDatePresets(now: Date = new Date()): DueDatePreset[] {
  return [
    { label: strings.tasks.noDueDate, value: '' },
    { label: strings.common.today, value: daysFromNow(0, now) },
    { label: strings.common.tomorrow, value: daysFromNow(1, now) },
    { label: strings.tasks.nextWeek, value: daysFromNow(DAYS_PER_WEEK, now) },
  ];
}
