import {
  fetchBaseQuery,
  type BaseQueryApi,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query';

import { API_URL } from '@/shared/config/env';
import type { AuthTokens } from '@/shared/types/api';
import { reportError } from '@/shared/lib/report-error';

import { apiErrorFromResponse, networkError, type ApiError } from './errors';

import { sessionCleared, tokensRefreshed, type SessionState } from '@/shared/store/session-slice';

const HTTP_UNAUTHORIZED = 401;
const HTTP_SERVER_ERROR_MIN = 500;
const REFRESH_PATH = '/auth/refresh';
/** Routes where a 401 means "bad credentials", not "expired access token". */
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/google', REFRESH_PATH, '/users'];

type SessionApi = Pick<BaseQueryApi, 'getState' | 'dispatch'>;

function selectAuth(api: Pick<BaseQueryApi, 'getState'>): SessionState {
  return (api.getState() as { session: SessionState }).session;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Success responses are wrapped as `{ data, statusCode, message, timestamp, path }`. */
function unwrapEnvelope(body: unknown): unknown {
  return isRecord(body) && 'data' in body && 'statusCode' in body ? body.data : body;
}

function isAuthTokens(value: unknown): value is AuthTokens {
  return (
    isRecord(value) && typeof value.accessToken === 'string' && typeof value.refreshToken === 'string'
  );
}

async function performRefresh(api: SessionApi): Promise<boolean> {
  const { refreshToken } = selectAuth(api);
  if (!refreshToken) {
    api.dispatch(sessionCleared());
    return false;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${REFRESH_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch (error) {
    // Offline: keep the session, the request that triggered the refresh fails with its own error.
    reportError('auth.refresh', error);
    return false;
  }

  if (response.status >= HTTP_SERVER_ERROR_MIN) return false;
  const tokens = response.ok ? unwrapEnvelope(await response.json()) : null;
  if (!isAuthTokens(tokens)) {
    api.dispatch(sessionCleared());
    return false;
  }
  api.dispatch(tokensRefreshed({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }));
  return true;
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Refreshes the access token. Concurrent callers share a single request (mutex), so a burst of
 * 401s triggers exactly one `/auth/refresh`. Resolves to `false` when the session could not be
 * renewed (and has been cleared if the server rejected the refresh token).
 */
export function refreshSession(api: SessionApi): Promise<boolean> {
  refreshInFlight ??= performRefresh(api).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers, api) => {
    const { accessToken } = selectAuth(api);
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    return headers;
  },
});

function normalizeError(error: FetchBaseQueryError): ApiError {
  if (typeof error.status === 'number') return apiErrorFromResponse(error.status, error.data);
  if (error.status === 'PARSING_ERROR') return apiErrorFromResponse(error.originalStatus, null);
  return networkError();
}

function isPublicAuthRoute(args: string | FetchArgs): boolean {
  const url = typeof args === 'string' ? args : args.url;
  return PUBLIC_AUTH_PATHS.some((path) => url.startsWith(path));
}

/**
 * Base query for every endpoint: attaches the bearer token, unwraps the `data` envelope,
 * normalizes errors and transparently refreshes the session once on 401.
 */
export const baseQuery: BaseQueryFn<string | FetchArgs, unknown, ApiError, object, FetchBaseQueryMeta> =
  async (args, api, extraOptions) => {
    const tokenUsed = selectAuth(api).accessToken;
    let result = await rawBaseQuery(args, api, extraOptions);

    if (result.error?.status === HTTP_UNAUTHORIZED && tokenUsed && !isPublicAuthRoute(args)) {
      const currentToken = selectAuth(api).accessToken;
      const alreadyRefreshed = currentToken !== null && currentToken !== tokenUsed;
      if (alreadyRefreshed || (await refreshSession(api))) {
        result = await rawBaseQuery(args, api, extraOptions);
      }
    }

    if (result.error) return { error: normalizeError(result.error), meta: result.meta };
    return { data: unwrapEnvelope(result.data), meta: result.meta };
  };
