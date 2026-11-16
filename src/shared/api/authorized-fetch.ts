import { fetch } from 'expo/fetch';

import { API_URL } from '@/shared/config/env';
import { store } from '@/shared/store/store';

import { refreshSession } from './base-query';

const HTTP_UNAUTHORIZED = 401;

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;
type FetchResponse = Awaited<ReturnType<typeof fetch>>;

function withBearer(init: FetchInit): FetchInit {
  const token = store.getState().session.accessToken;
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return { ...init, headers };
}

/**
 * `expo/fetch` (streaming-capable) against the API with the bearer token attached. Used by
 * requests that RTK Query cannot model, such as SSE streams. Refreshes the session once on 401.
 */
export async function authorizedFetch(path: string, init: FetchInit = {}): Promise<FetchResponse> {
  const url = `${API_URL}${path}`;
  const response = await fetch(url, withBearer(init));
  if (response.status !== HTTP_UNAUTHORIZED) return response;

  const refreshed = await refreshSession({ getState: store.getState, dispatch: store.dispatch });
  return refreshed ? fetch(url, withBearer(init)) : response;
}
