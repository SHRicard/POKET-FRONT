import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { reportError } from '@/shared/lib/report-error';
import { selectCurrentUser, useAppSelector } from '@/shared/store';

import { calendarIdsForAccounts, listCalendarAccounts } from '../model/accounts';
import { addAccount, removeAccount, resolveAccounts, sameAccount } from '../model/preference';
import {
  getCalendarPreference,
  loadCalendarPreference,
  setCalendarPreference,
  subscribeCalendarPreference,
} from '../services/calendar-preference-store';
import { getCalendarAccess, listDeviceCalendars, requestCalendarAccess } from '../services/device-calendar';
import type { CalendarAccess, CalendarPreference, DeviceCalendar } from '../types';

export interface CheckedAccount {
  email: string;
  /** It is the e-mail of the user's profile. */
  isProfile: boolean;
  /** The phone has a calendar for it (otherwise nothing can be read from it). */
  isOnPhone: boolean;
}

export interface CalendarSettings {
  /** `null` while the permission is being read. */
  access: CalendarAccess | null;
  isEnabled: boolean;
  /** Accounts whose meetings are checked. */
  accounts: CheckedAccount[];
  /** Every account of the phone with a calendar, for the "Gestionar" sheet. */
  phoneAccounts: string[];
  isChecked: (account: string) => boolean;
  /** Calendars read for the checked accounts (their main calendars). */
  calendarIds: string[];
  /** Turning it on asks for the permission; resolves with the resulting access. */
  setEnabled: (enabled: boolean) => Promise<CalendarAccess | null>;
  setChecked: (account: string, checked: boolean) => void;
}

const save = (next: CalendarPreference) =>
  setCalendarPreference(next).catch((error: unknown) => reportError('calendar.preference.save', error));

/** Permission and calendars of the phone; never rejects (problems read as "unavailable"). */
async function readCalendarState(): Promise<{ access: CalendarAccess; calendars: DeviceCalendar[] }> {
  try {
    await loadCalendarPreference();
    const access = await getCalendarAccess();
    return { access, calendars: access === 'granted' ? await listDeviceCalendars() : [] };
  } catch (error) {
    reportError('calendar.settings', error);
    return { access: 'unavailable', calendars: [] };
  }
}

/** State of the calendar integration on this phone: permission and the accounts checked. */
export function useCalendarSettings(): CalendarSettings {
  const preference = useSyncExternalStore(subscribeCalendarPreference, getCalendarPreference, getCalendarPreference);
  const profileEmail = useAppSelector(selectCurrentUser)?.email;
  const [access, setAccess] = useState<CalendarAccess | null>(null);
  const [calendars, setCalendars] = useState<DeviceCalendar[]>([]);

  // Read on open and when coming back from the phone settings (the permission may have changed).
  useEffect(() => {
    let isMounted = true;
    const refresh = () => {
      void readCalendarState().then((state) => {
        if (!isMounted) return;
        setAccess(state.access);
        setCalendars(state.calendars);
      });
    };
    refresh();
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') refresh();
    });
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  const setEnabled = async (enabled: boolean): Promise<CalendarAccess | null> => {
    if (!enabled) {
      await save({ ...preference, enabled: false });
      return access;
    }
    const granted = access === 'granted' ? access : await requestCalendarAccess();
    setAccess(granted);
    if (granted !== 'granted') return granted;
    setCalendars(await listDeviceCalendars());
    await save({ ...preference, enabled: true });
    return granted;
  };

  const phoneAccounts = listCalendarAccounts(calendars);
  const checked = resolveAccounts(preference, profileEmail);
  const isChecked = (account: string) => checked.some((item) => sameAccount(item, account));

  return {
    access,
    isEnabled: preference.enabled && access === 'granted',
    accounts: checked.map((email) => ({
      email,
      isProfile: profileEmail !== undefined && sameAccount(email, profileEmail),
      isOnPhone: phoneAccounts.some((item) => sameAccount(item, email)),
    })),
    phoneAccounts,
    isChecked,
    calendarIds: calendarIdsForAccounts(calendars, checked),
    setEnabled,
    setChecked: (account, isOn) =>
      void save(
        isOn ? addAccount(preference, profileEmail, account) : removeAccount(preference, profileEmail, account),
      ),
  };
}
