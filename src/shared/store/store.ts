import { combineSlices, configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { api } from '@/shared/api/api';
import { reportError } from '@/shared/lib/report-error';

import {
  sessionCleared,
  sessionSlice,
  sessionStarted,
  tokensRefreshed,
  type SessionState,
} from './session-slice';
import { clearSession, saveSession } from './session-storage';

/**
 * Slices owned by features are injected lazily (`slice.injectInto(rootReducer)`), so `shared`
 * never imports a feature. Each feature augments this interface with its own slice.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LazyLoadedSlices {}

export const rootReducer = combineSlices(sessionSlice, api).withLazyLoadedSlices<LazyLoadedSlices>();

const listenerMiddleware = createListenerMiddleware();

/** Keeps secure storage in sync with the session held in memory. */
listenerMiddleware.startListening({
  matcher: isAnyOf(sessionStarted, tokensRefreshed),
  effect: async (_action, listenerApi) => {
    const { accessToken, refreshToken, user } = (listenerApi.getState() as { session: SessionState })
      .session;
    if (!accessToken || !refreshToken) return;
    try {
      await saveSession({ accessToken, refreshToken, user });
    } catch (error) {
      reportError('session.save', error);
    }
  },
});

/** Logging out drops every cached server response and the persisted tokens. */
listenerMiddleware.startListening({
  actionCreator: sessionCleared,
  effect: async (_action, listenerApi) => {
    listenerApi.dispatch(api.util.resetApiState());
    try {
      await clearSession();
    } catch (error) {
      reportError('session.clear', error);
    }
  },
});

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(listenerMiddleware.middleware).concat(api.middleware),
});

// Enables refetchOnFocus / refetchOnReconnect.
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
