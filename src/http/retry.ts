import { ConnectionError, RateLimitError, ServerError } from "../errors/index.js";

/** Milliseconds to wait before the next try, or `null` when the error must not be retried. */
export function retryDelay(error: unknown, attempt: number, maxRetries: number): number | null {
  if (attempt >= maxRetries) {
    return null;
  }

  if (error instanceof RateLimitError) {
    // Only rate_limited clears in seconds. quota_exceeded and the daily codes send a Retry-After that runs to the
    // Asia/Dhaka midnight or the month end, so waiting is never right.
    if (error.code !== "rate_limited") {
      return null;
    }

    if (error.retryAfter !== null) {
      return error.retryAfter * 1000;
    }

    return backoff(attempt);
  }

  if (error instanceof ServerError || error instanceof ConnectionError) {
    return backoff(attempt);
  }

  return null;
}

function backoff(attempt: number): number {
  const base = Math.min(8000, 500 * 2 ** attempt);

  return base / 2 + Math.random() * (base / 2);
}
