import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthTokens, AuthUser } from '@/shared/types/api';

export interface SessionState {
  /** `hydrating` until the persisted session has been read from secure storage. */
  status: 'hydrating' | 'ready';
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
}

export interface SessionPayload extends AuthTokens {
  user: AuthUser | null;
}

const initialState: SessionState = {
  status: 'hydrating',
  accessToken: null,
  refreshToken: null,
  user: null,
};

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionHydrated(state, action: PayloadAction<SessionPayload | null>) {
      state.status = 'ready';
      state.accessToken = action.payload?.accessToken ?? null;
      state.refreshToken = action.payload?.refreshToken ?? null;
      state.user = action.payload?.user ?? null;
    },
    sessionStarted(state, action: PayloadAction<SessionPayload>) {
      state.status = 'ready';
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.user = action.payload.user;
    },
    tokensRefreshed(state, action: PayloadAction<AuthTokens>) {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
    },
    sessionCleared(state) {
      state.status = 'ready';
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
    },
  },
  selectors: {
    selectIsAuthenticated: (state) => state.accessToken !== null,
    selectIsHydrating: (state) => state.status === 'hydrating',
    selectCurrentUser: (state) => state.user,
  },
});

export const { sessionHydrated, sessionStarted, tokensRefreshed, sessionCleared } = sessionSlice.actions;
export const { selectIsAuthenticated, selectIsHydrating, selectCurrentUser } = sessionSlice.selectors;
