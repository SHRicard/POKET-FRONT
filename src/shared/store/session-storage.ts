import * as SecureStore from 'expo-secure-store';

import type { AuthUser } from '@/shared/types/api';

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: AuthUser | null;
}

/** Tokens are stored under separate keys to stay below the per-item size limit of the keychain. */
const SESSION_STORAGE_KEYS = {
  accessToken: 'auth.access_token',
  refreshToken: 'auth.refresh_token',
  user: 'auth.user',
} as const;

function parseStoredUser(raw: string | null): AuthUser | null {
  if (!raw) return null;
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null) return null;
  const candidate = parsed as Partial<AuthUser>;
  return typeof candidate.id === 'string' && typeof candidate.email === 'string'
    ? (candidate as AuthUser)
    : null;
}

export async function loadSession(): Promise<StoredSession | null> {
  const [accessToken, refreshToken, rawUser] = await Promise.all([
    SecureStore.getItemAsync(SESSION_STORAGE_KEYS.accessToken),
    SecureStore.getItemAsync(SESSION_STORAGE_KEYS.refreshToken),
    SecureStore.getItemAsync(SESSION_STORAGE_KEYS.user),
  ]);
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken, user: parseStoredUser(rawUser) };
}

export async function saveSession(session: StoredSession): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(SESSION_STORAGE_KEYS.accessToken, session.accessToken),
    SecureStore.setItemAsync(SESSION_STORAGE_KEYS.refreshToken, session.refreshToken),
    SecureStore.setItemAsync(SESSION_STORAGE_KEYS.user, JSON.stringify(session.user)),
  ]);
}

export async function clearSession(): Promise<void> {
  await Promise.all(
    Object.values(SESSION_STORAGE_KEYS).map((key) => SecureStore.deleteItemAsync(key)),
  );
}
