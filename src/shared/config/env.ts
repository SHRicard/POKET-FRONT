const DEFAULT_API_URL = 'http://localhost:3000/api/v1';

/** Base URL of the backend, without a trailing slash. Set `EXPO_PUBLIC_API_URL` in `.env`. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, '');

/**
 * OAuth *Web* client ID used to request the Google ID token the backend verifies
 * (`POST /auth/google`). `null` disables Google Sign-In.
 */
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || null;

/** Store pages of the app, linked from the web page. `null` hides the button. */
export const PLAY_STORE_URL = process.env.EXPO_PUBLIC_PLAY_STORE_URL?.trim() || null;
export const APP_STORE_URL = process.env.EXPO_PUBLIC_APP_STORE_URL?.trim() || null;
