import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { reportError } from '@/shared/lib/report-error';

import type { AgendaMeeting } from '../model/agenda';
import { listDayMeetings } from '../services/device-calendar';

/** How often the "now" badge is recomputed while the screen is open. */
const AGENDA_REFRESH_MS = 60_000;

interface AgendaState {
  /** `null` while loading. */
  meetings: AgendaMeeting[] | null;
  failed: boolean;
}

export interface DayAgenda extends AgendaState {
  /** Reads the phone calendar again right now ("Actualizar"). */
  reload: () => void;
  isReloading: boolean;
}

/** Today's meetings of the given calendars, refreshed every minute and when the app comes back. */
export function useDayAgenda(calendarIds: readonly string[], enabled: boolean): DayAgenda {
  const [agenda, setAgenda] = useState<AgendaState>({ meetings: null, failed: false });
  const [reloadCount, setReloadCount] = useState(0);
  const [isReloading, setReloading] = useState(false);
  const idsKey = calendarIds.join('|');

  useEffect(() => {
    if (!enabled) return;
    let isMounted = true;
    const ids = idsKey ? idsKey.split('|') : [];
    const load = () => {
      listDayMeetings(ids, new Date())
        .then((meetings) => {
          if (isMounted) setAgenda({ meetings, failed: false });
        })
        .catch((error: unknown) => {
          reportError('calendar.agenda', error);
          if (isMounted) setAgenda({ meetings: [], failed: true });
        })
        .finally(() => {
          if (isMounted) setReloading(false);
        });
    };
    load();
    const timer = setInterval(load, AGENDA_REFRESH_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') load();
    });
    return () => {
      isMounted = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [idsKey, enabled, reloadCount]);

  const reload = () => {
    setReloading(true);
    setReloadCount((count) => count + 1);
  };

  return { ...agenda, reload, isReloading };
}
