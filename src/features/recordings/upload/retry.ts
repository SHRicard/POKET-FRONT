// Imported from the module (not the barrel) so this file stays free of the API client.
import { isApiError } from '@/shared/api/errors';

import { UploadHttpError } from './types';

const HTTP_REQUEST_TIMEOUT = 408;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR_MIN = 500;
const NETWORK_STATUS = 0;
const BACKOFF_FACTOR = 2;
/** Up to this fraction of the delay is added at random so retries do not synchronize. */
const JITTER_RATIO = 0.25;

export interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  wait: (ms: number) => Promise<void>;
  onRetry?: (attempt: number) => void;
  signal?: AbortSignal;
  random?: () => number;
}

function isRetryableStatus(status: number): boolean {
  return (
    status === NETWORK_STATUS ||
    status === HTTP_REQUEST_TIMEOUT ||
    status === HTTP_TOO_MANY_REQUESTS ||
    status >= HTTP_SERVER_ERROR_MIN
  );
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/** Network failures and transient server errors are retried; client errors (4xx) are not. */
export function isRetryableError(error: unknown): boolean {
  if (isAbortError(error)) return false;
  if (isApiError(error)) return isRetryableStatus(error.status);
  if (error instanceof UploadHttpError) return isRetryableStatus(error.status);
  return true;
}

/** Exponential backoff: base, 2×base, 4×base... capped at `maxDelayMs`, plus jitter. */
export function backoffDelay(
  attempt: number,
  { baseDelayMs, maxDelayMs, random = Math.random }: Pick<RetryOptions, 'baseDelayMs' | 'maxDelayMs' | 'random'>,
): number {
  const exponential = Math.min(maxDelayMs, baseDelayMs * BACKOFF_FACTOR ** (attempt - 1));
  return Math.round(exponential * (1 + random() * JITTER_RATIO));
}

/** Runs `task`, retrying retryable failures with exponential backoff. */
export async function withRetry<T>(task: () => Promise<T>, options: RetryOptions): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      const canRetry =
        attempt < options.maxAttempts && isRetryableError(error) && options.signal?.aborted !== true;
      if (!canRetry) throw error;
      await options.wait(backoffDelay(attempt, options));
      options.onRetry?.(attempt + 1);
    }
  }
}
