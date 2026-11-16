import { useState } from 'react';

import { toApiError, type ApiError } from '@/shared/api';
import { strings } from '@/shared/strings';
import { reportError } from '@/shared/lib/report-error';
import { sessionCleared, sessionStarted, useAppDispatch } from '@/shared/store';
import type { LoginRequest, RegisterRequest } from '@/shared/types/api';

import {
  useGoogleLoginMutation,
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
} from '../api/auth-api';
import {
  forgetGoogleAccount,
  requestGoogleIdToken,
  type GoogleSignInFailure,
} from '../services/google-sign-in';

interface AuthAction<TInput> {
  submit: (input: TInput) => Promise<void>;
  isLoading: boolean;
  error: ApiError | null;
  /** Clears the last server error (e.g. when the user edits the form). */
  reset: () => void;
}

/** Logs in and starts the session; navigation reacts to the session state. */
export function useSignIn(): AuthAction<LoginRequest> {
  const dispatch = useAppDispatch();
  const [login, { isLoading, error, reset }] = useLoginMutation();

  const submit = async (credentials: LoginRequest) => {
    const result = await login(credentials);
    if (result.data) dispatch(sessionStarted(result.data));
  };

  return { submit, isLoading, error: error ? toApiError(error) : null, reset };
}

/** Creates the account and then logs in with the same credentials. */
export function useSignUp(): AuthAction<RegisterRequest> {
  const [register, registerState] = useRegisterMutation();
  const signIn = useSignIn();

  const submit = async ({ fullName, email, password }: RegisterRequest) => {
    const result = await register({ fullName, email, password });
    if (!result.error) await signIn.submit({ email, password });
  };

  const error = registerState.error ? toApiError(registerState.error) : signIn.error;
  const reset = () => {
    registerState.reset();
    signIn.reset();
  };
  return { submit, isLoading: registerState.isLoading || signIn.isLoading, error, reset };
}

/**
 * True when the request was cancelled by the client. Happens on logout with an expired session:
 * the 401 triggers a refresh, the refresh fails and clears the session, and clearing the session
 * resets the API state, which aborts the logout request itself.
 */
function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}

const GOOGLE_ERROR_STATUS = 0;

function googleError(reason: GoogleSignInFailure): ApiError {
  return {
    status: GOOGLE_ERROR_STATUS,
    code: `google_${reason}`,
    message: strings.auth.googleErrors[reason],
  };
}

/**
 * Signs in with the native Google account picker: gets a Google ID token on the device, exchanges
 * it for our own tokens at `POST /auth/google` and starts the session. Cancelling is not an error.
 */
export function useGoogleSignIn(): AuthAction<void> {
  const dispatch = useAppDispatch();
  const [googleLogin, { isLoading: isExchanging, error: serverError, reset: resetServer }] =
    useGoogleLoginMutation();
  const [isPicking, setIsPicking] = useState(false);
  const [deviceError, setDeviceError] = useState<ApiError | null>(null);

  const submit = async () => {
    setDeviceError(null);
    resetServer();
    setIsPicking(true);
    const result = await requestGoogleIdToken();
    setIsPicking(false);

    if (result.type === 'cancelled') return;
    if (result.type === 'error') {
      if (result.cause) reportError('auth.google', result.cause);
      setDeviceError(googleError(result.reason));
      return;
    }

    const response = await googleLogin({ idToken: result.idToken });
    if (response.data) dispatch(sessionStarted(response.data));
  };

  const reset = () => {
    setDeviceError(null);
    resetServer();
  };

  const error = deviceError ?? (serverError ? toApiError(serverError) : null);
  return { submit, isLoading: isPicking || isExchanging, error, reset };
}

export function useSignOut(): () => Promise<void> {
  const dispatch = useAppDispatch();
  const [logout] = useLogoutMutation();

  return async () => {
    const result = await logout();
    // The local session is cleared even if the server could not be reached.
    if (result.error && !isAbortError(result.error)) reportError('auth.logout', result.error);
    // Next time the account picker is shown again instead of reusing the last Google account.
    forgetGoogleAccount().catch((error: unknown) => reportError('auth.google.signOut', error));
    dispatch(sessionCleared());
  };
}
