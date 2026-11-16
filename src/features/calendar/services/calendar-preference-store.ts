import { readPreference, writePreference } from '@/shared/lib/preference-storage';
import { reportError } from '@/shared/lib/report-error';

import { CALENDAR_PREFERENCE_KEY } from '../constants';
import {
  DEFAULT_CALENDAR_PREFERENCE,
  parseCalendarPreference,
  serializeCalendarPreference,
} from '../model/preference';
import type { CalendarPreference } from '../types';

type Listener = () => void;

let preference: CalendarPreference = DEFAULT_CALENDAR_PREFERENCE;
let loading: Promise<CalendarPreference> | null = null;
const listeners = new Set<Listener>();

/** Loads the stored preference once; later calls reuse the same read. */
export function loadCalendarPreference(): Promise<CalendarPreference> {
  loading ??= readPreference(CALENDAR_PREFERENCE_KEY)
    .then((raw) => {
      preference = parseCalendarPreference(raw);
      listeners.forEach((listener) => listener());
      return preference;
    })
    .catch((error: unknown) => {
      reportError('calendar.preference.load', error);
      loading = null;
      return preference;
    });
  return loading;
}

export const getCalendarPreference = (): CalendarPreference => preference;

export function subscribeCalendarPreference(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function setCalendarPreference(next: CalendarPreference): Promise<void> {
  preference = next;
  listeners.forEach((listener) => listener());
  await writePreference(CALENDAR_PREFERENCE_KEY, serializeCalendarPreference(next));
}
