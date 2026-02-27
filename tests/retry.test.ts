import { describe, it, expect, vi } from 'vitest';
import { retryWithBackoff, NonRetryableError } from '../src/retry';

describe('retryWithBackoff', () => {
  it('returns immediately on success', async () => {
    const fn = vi.fn().mockResolvedValue('ok');
    const result = await retryWithBackoff(fn, 3);
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries on transient errors and eventually succeeds', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('temporary'))
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValue('recovered');

    const result = await retryWithBackoff(fn, 3);
    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws after exhausting all retries', async () => {
    const error = new Error('persistent');
    const fn = vi.fn().mockRejectedValue(error);

    await expect(retryWithBackoff(fn, 3)).rejects.toThrow('persistent');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('does NOT retry on 4xx non-retryable HTTP errors', async () => {
    const httpError = Object.assign(new Error('Unauthorized'), { status: 401 });
    const fn = vi.fn().mockRejectedValue(httpError);

    await expect(retryWithBackoff(fn, 3)).rejects.toThrow('Unauthorized');
    // Should bail immediately — no retries
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('DOES retry on 429 rate-limit errors', async () => {
    const rateLimitError = Object.assign(new Error('Rate limited'), { status: 429 });
    const fn = vi
      .fn()
      .mockRejectedValueOnce(rateLimitError)
      .mockResolvedValue('ok after wait');

    const result = await retryWithBackoff(fn, 3);
    expect(result).toBe('ok after wait');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('does NOT retry on NonRetryableError', async () => {
    const fn = vi.fn().mockRejectedValue(new NonRetryableError('bad input'));

    await expect(retryWithBackoff(fn, 3)).rejects.toThrow('bad input');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
