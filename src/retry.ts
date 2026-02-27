export class NonRetryableError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = 'NonRetryableError';
  }
}

/** Returns true for errors that should never be retried (client-side errors). */
function isNonRetryable(error: unknown): boolean {
  if (error instanceof NonRetryableError) return true;
  // HTTP 4xx errors from API SDKs expose a `status` property
  if (
    error !== null &&
    typeof error === 'object' &&
    'status' in error &&
    typeof (error as Record<string, unknown>).status === 'number'
  ) {
    const status = (error as { status: number }).status;
    // 4xx except 429 (rate-limit) should not be retried
    return status >= 400 && status < 500 && status !== 429;
  }
  return false;
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (isNonRetryable(error)) {
        throw error;
      }

      if (attempt < maxRetries - 1) {
        // Exponential backoff with jitter to avoid thundering herd
        const base = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
        const jitter = Math.random() * 200;
        await new Promise((resolve) => setTimeout(resolve, base + jitter));
      }
    }
  }

  throw lastError;
}
