import { strings } from '@/shared/strings';

import { FULL_NAME_MAX_LENGTH, FULL_NAME_MIN_LENGTH, PASSWORD_MIN_LENGTH } from '../constants';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** The backend only accepts letters and spaces in `fullName`. */
const FULL_NAME_PATTERN = /^[\p{L} ]+$/u;

/** Each validator returns the error message to show, or `null` when the value is valid. */
export function validateEmail(email: string): string | null {
  return EMAIL_PATTERN.test(email.trim()) ? null : strings.auth.invalidEmail;
}

export function validatePassword(password: string): string | null {
  return password.length >= PASSWORD_MIN_LENGTH
    ? null
    : strings.auth.passwordTooShort(PASSWORD_MIN_LENGTH);
}

export function validateFullName(fullName: string): string | null {
  const trimmed = fullName.trim();
  const isValid =
    trimmed.length >= FULL_NAME_MIN_LENGTH &&
    trimmed.length <= FULL_NAME_MAX_LENGTH &&
    FULL_NAME_PATTERN.test(trimmed);
  return isValid ? null : strings.auth.invalidFullName;
}
