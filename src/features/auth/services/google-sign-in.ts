import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';

import { GOOGLE_WEB_CLIENT_ID } from '@/shared/config/env';

/** Outcome of the native Google sign-in sheet. */
export type GoogleSignInResult =
  | { type: 'success'; idToken: string }
  | { type: 'cancelled' }
  | { type: 'error'; reason: GoogleSignInFailure; cause?: unknown };

export type GoogleSignInFailure = 'play_services' | 'in_progress' | 'no_id_token' | 'unknown';

/** Google Sign-In is available when the OAuth web client ID is configured. */
export const isGoogleSignInAvailable = GOOGLE_WEB_CLIENT_ID !== null;

let isConfigured = false;

function ensureConfigured(webClientId: string) {
  if (isConfigured) return;
  // `webClientId` makes Google issue an ID token whose audience is the backend's client ID.
  GoogleSignin.configure({ webClientId, scopes: ['email', 'profile'] });
  isConfigured = true;
}

/**
 * Opens the Google account picker and returns the ID token to send to `POST /auth/google`.
 * Never throws: every failure is mapped to a `GoogleSignInResult`.
 */
export async function requestGoogleIdToken(): Promise<GoogleSignInResult> {
  if (!isGoogleSignInAvailable || GOOGLE_WEB_CLIENT_ID === null) {
    return { type: 'error', reason: 'unknown' };
  }
  ensureConfigured(GOOGLE_WEB_CLIENT_ID);

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) return { type: 'cancelled' };

    const { idToken } = response.data;
    return idToken ? { type: 'success', idToken } : { type: 'error', reason: 'no_id_token' };
  } catch (error) {
    if (isErrorWithCode(error)) {
      switch (error.code) {
        case statusCodes.SIGN_IN_CANCELLED:
          return { type: 'cancelled' };
        case statusCodes.IN_PROGRESS:
          return { type: 'error', reason: 'in_progress', cause: error };
        case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
          return { type: 'error', reason: 'play_services', cause: error };
      }
    }
    return { type: 'error', reason: 'unknown', cause: error };
  }
}

/**
 * Forgets the Google account chosen on this device, so the next sign-in shows the account picker
 * again. Safe to call when the user never used Google.
 */
export async function forgetGoogleAccount(): Promise<void> {
  if (!isGoogleSignInAvailable || GOOGLE_WEB_CLIENT_ID === null) return;
  ensureConfigured(GOOGLE_WEB_CLIENT_ID);
  await GoogleSignin.signOut();
}
