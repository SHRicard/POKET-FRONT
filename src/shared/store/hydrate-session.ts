import { reportError } from '@/shared/lib/report-error';

import { sessionHydrated } from './session-slice';
import { loadSession } from './session-storage';
import type { AppDispatch } from './store';

/** Reads the persisted session once at startup; routes render only after this resolves. */
export function hydrateSession() {
  return async (dispatch: AppDispatch): Promise<void> => {
    try {
      dispatch(sessionHydrated(await loadSession()));
    } catch (error) {
      reportError('session.hydrate', error);
      dispatch(sessionHydrated(null));
    }
  };
}
