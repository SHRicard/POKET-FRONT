import { strings } from '@/shared/strings';

/** Status used when the request never reached the server. */
const NETWORK_ERROR_STATUS = 0;
const NETWORK_ERROR_CODE = 'network_error';
const UNKNOWN_ERROR_CODE = 'unknown_error';

/** Normalized error produced by the API layer. */
export interface ApiError {
  status: number;
  code: string;
  message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isApiError(value: unknown): value is ApiError {
  return (
    isRecord(value) &&
    typeof value.status === 'number' &&
    typeof value.code === 'string' &&
    typeof value.message === 'string'
  );
}

function readMessage(raw: unknown): string | undefined {
  if (typeof raw === 'string' && raw.length > 0) return raw;
  if (Array.isArray(raw)) {
    const parts = raw.filter((part): part is string => typeof part === 'string');
    return parts.length > 0 ? parts.join('\n') : undefined;
  }
  return undefined;
}

/** Builds an `ApiError` from an HTTP status and the (already parsed) error body. */
export function apiErrorFromResponse(status: number, body: unknown): ApiError {
  const code = isRecord(body) && typeof body.code === 'string' ? body.code : `http_${status}`;
  const message = (isRecord(body) ? readMessage(body.message) : undefined) ?? strings.errors.generic;
  return { status, code, message };
}

export function networkError(detail?: string): ApiError {
  return {
    status: NETWORK_ERROR_STATUS,
    code: NETWORK_ERROR_CODE,
    message: detail ?? strings.errors.network,
  };
}

/** Converts anything thrown or returned by RTK Query / fetch into an `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;
  if (isRecord(error) && typeof error.message === 'string' && error.message.length > 0) {
    return { status: NETWORK_ERROR_STATUS, code: UNKNOWN_ERROR_CODE, message: error.message };
  }
  return { status: NETWORK_ERROR_STATUS, code: UNKNOWN_ERROR_CODE, message: strings.errors.generic };
}

export function hasErrorCode(error: unknown, code: string): boolean {
  return isApiError(error) && error.code === code;
}

/** User-facing (Spanish) message for a backend error code, or the fallback when it is not a known one. */
function getCodeMessage(code: string, fallback: string): string {
  const known: Record<string, string> = strings.errorCodes;
  return known[code] ?? fallback;
}

/** User-facing (Spanish) message for an error; falls back to the server message. */
export function getErrorMessage(error: unknown): string {
  const apiError = toApiError(error);
  return getCodeMessage(apiError.code, apiError.message);
}

/** Message for the pipeline error stored in a recording. */
export function getPipelineErrorMessage(error: { code: string; message: string } | undefined): string {
  return error ? getCodeMessage(error.code, error.message) : strings.errors.generic;
}
