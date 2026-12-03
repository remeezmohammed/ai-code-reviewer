import { describe, it, expect, beforeEach, vi } from 'vitest';
import { withRetry, withTimeout, ReviewError, ErrorCodes } from '../src/utils/error-handler';
import { RateLimiter, DEFAULT_RATE_LIMITS } from '../src/utils/rate-limiter';

describe('Utility Functions', () => {
  describe('withRetry', () => {
    it('should succeed on first attempt', async () => {
      const fn = vi.fn().mockResolvedValue('success');
      const result = await withRetry(fn, 3, 100);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should succeed after one failure with retry', async () => {
      let callCount = 0;
      const fn = vi.fn(async () => {
        callCount++;
        if (callCount === 1) {
          throw new Error('First attempt failed');
        }
        return 'success';
      });

      const result = await withRetry(fn, 3, 100);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should give up after maximum retries', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('Always fails'));

      try {
        await withRetry(fn, 2, 100);
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(ReviewError);
        const reviewError = error as ReviewError;
        expect(reviewError.code).toBe(ErrorCodes.RETRY_EXHAUSTED);
      }

      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should include last error in ReviewError metadata', async () => {
      const testError = new Error('Test error message');
      const fn = vi.fn().mockRejectedValue(testError);

      try {
        await withRetry(fn, 2, 100);
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(ReviewError);
        const reviewError = error as ReviewError;
        expect(reviewError.metadata?.lastError).toBe('Test error message');
        expect(reviewError.metadata?.maxRetries).toBe(2);
      }
    });

    it('should use exponential backoff', async () => {
      vi.useFakeTimers();

      let callCount = 0;
      const fn = vi.fn(async () => {
        callCount++;
        if (callCount < 3) {
          throw new Error('Fail');
        }
        return 'success';
      });

      const promise = withRetry(fn, 3, 100);

      // First call happens immediately
      expect(fn).toHaveBeenCalledTimes(1);

      // Fast-forward to trigger first retry (100ms + jitter)
      await vi.advanceTimersByTimeAsync(200);
      expect(fn).toHaveBeenCalledTimes(2);

      // Second retry with exponential backoff (200ms + jitter)
      await vi.advanceTimersByTimeAsync(300);

      const result = await promise;
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);

      vi.useRealTimers();
    });

    it('should use default parameters', async () => {
      const fn = vi.fn().mockResolvedValue('success');
      const result = await withRetry(fn);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('withTimeout', () => {
    it('should return result when operation completes before timeout', async () => {
      const fn = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return 'completed';
      });

      const result = await withTimeout(fn, 500, 'Test timeout');

      expect(result).toBe('completed');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should reject when operation exceeds timeout', async () => {
      vi.useFakeTimers();
      try {
        const fn = vi.fn(async () => {
          await new Promise(resolve => setTimeout(resolve, 5000));
          return 'completed';
        });

        let rejectionError: unknown;
        const promise = withTimeout(fn, 1000, 'Test timeout')
          .then(() => {
            expect.fail('Should not succeed');
          })
          .catch((error) => {
            rejectionError = error;
          });

        // Fast-forward past the timeout
        await vi.advanceTimersByTimeAsync(1100);
        await promise;

        expect(rejectionError).toBeInstanceOf(ReviewError);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should include timeout duration in error metadata', async () => {
      vi.useFakeTimers();
      try {
        const fn = vi.fn(async () => {
          await new Promise(resolve => setTimeout(resolve, 5000));
        });

        let capturedError: unknown;
        const promise = withTimeout(fn, 1000)
          .then(() => {
            expect.fail('Should not succeed');
          })
          .catch((error) => {
            capturedError = error;
          });

        await vi.advanceTimersByTimeAsync(1100);
        await promise;

        expect(capturedError).toBeInstanceOf(ReviewError);
        const reviewError = capturedError as ReviewError;
        expect(reviewError.metadata?.timeoutMs).toBe(1000);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should use custom error message', async () => {
      vi.useFakeTimers();
      try {
        const fn = vi.fn(async () => {
          await new Promise(resolve => setTimeout(resolve, 5000));
        });

        const customMessage = 'Custom timeout message';
        let capturedError: unknown;
        const promise = withTimeout(fn, 1000, customMessage)
          .then(() => {
            expect.fail('Should not succeed');
          })
          .catch((error) => {
            capturedError = error;
          });

        await vi.advanceTimersByTimeAsync(1100);
        await promise;

        expect(capturedError).toBeInstanceOf(ReviewError);
        if (capturedError instanceof ReviewError) {
          expect(capturedError.message).toBe(customMessage);
        }
      } finally {
        vi.useRealTimers();
      }
    });

    it('should use default error message', async () => {
      vi.useFakeTimers();
      try {
        const fn = vi.fn(async () => {
          await new Promise(resolve => setTimeout(resolve, 5000));
        });

        let capturedError: unknown;
        const promise = withTimeout(fn, 1000)
          .then(() => {
            expect.fail('Should not succeed');
          })
          .catch((error) => {
            capturedError = error;
          });

        await vi.advanceTimersByTimeAsync(1100);
        await promise;

        expect(capturedError).toBeInstanceOf(ReviewError);
        if (capturedError instanceof ReviewError) {
          expect(capturedError.message).toBe('Operation timed out');
        }
      } finally {
        vi.useRealTimers();
      }
    });

    it('should handle synchronous completion', async () => {
      const fn = vi.fn(async () => 'immediate');

      const result = await withTimeout(fn, 1000);
      expect(result).toBe('immediate');
    });
  });

  describe('RateLimiter', () => {
    let limiter: RateLimiter;

    beforeEach(() => {
      limiter = new RateLimiter();
    });

    it('should allow requests within limits', async () => {
      expect(limiter.canProceed(1000)).toBe(true);

      await limiter.acquire(1000);
      expect(limiter.getStatus().activeRequests).toBe(1);

      limiter.release();
      expect(limiter.getStatus().activeRequests).toBe(0);
    });

    it('should block requests when concurrent limit is reached', async () => {
      vi.useFakeTimers();

      const limiter = new RateLimiter({ maxConcurrent: 2 });

      // Fill concurrent slots
      await limiter.acquire(1000);
      await limiter.acquire(1000);

      expect(limiter.getStatus().activeRequests).toBe(2);
      expect(limiter.canProceed(1000)).toBe(false);

      // Try to acquire when at limit - should wait
      const acquirePromise = limiter.acquire(1000);

      // Should still be blocked
      await vi.advanceTimersByTimeAsync(100);
      expect(limiter.getStatus().activeRequests).toBe(2);

      // Release a slot
      limiter.release();

      // Now the pending acquire should succeed
      await vi.advanceTimersByTimeAsync(100);

      await acquirePromise;
      expect(limiter.getStatus().activeRequests).toBe(2);

      vi.useRealTimers();
    });

    it('should block requests when request rate limit is reached', async () => {
      vi.useFakeTimers();

      const limiter = new RateLimiter({
        maxRequestsPerMinute: 2,
        maxConcurrent: 10,
        maxTokensPerMinute: 100000
      });

      // Fill the request limit
      await limiter.acquire(1000);
      await limiter.acquire(1000);

      expect(limiter.getStatus().requestsInWindow).toBe(2);
      expect(limiter.canProceed(1000)).toBe(false);

      // Try to acquire - should wait
      const acquirePromise = limiter.acquire(1000);

      // Fast-forward past the 60-second window
      await vi.advanceTimersByTimeAsync(70000);

      await acquirePromise;
      expect(limiter.getStatus().requestsInWindow).toBe(1);

      vi.useRealTimers();
    });

    it('should block requests when token limit is reached', async () => {
      vi.useFakeTimers();

      const limiter = new RateLimiter({
        maxRequestsPerMinute: 100,
        maxConcurrent: 10,
        maxTokensPerMinute: 2000
      });

      // Fill the token limit
      await limiter.acquire(1000);
      await limiter.acquire(1000);

      expect(limiter.getStatus().tokensInWindow).toBe(2000);
      expect(limiter.canProceed(1000)).toBe(false);

      // Try to acquire - should wait
      const acquirePromise = limiter.acquire(1000);

      // Fast-forward past the 60-second window
      await vi.advanceTimersByTimeAsync(70000);

      await acquirePromise;
      expect(limiter.getStatus().tokensInWindow).toBe(1000);

      vi.useRealTimers();
    });

    it('should track actual token usage on release', async () => {
      await limiter.acquire(1000);

      let status = limiter.getStatus();
      expect(status.tokensInWindow).toBe(1000);

      // Release with actual token count
      limiter.release(500);

      status = limiter.getStatus();
      expect(status.tokensInWindow).toBe(500);
    });

    it('should use default configuration', () => {
      const limiter = new RateLimiter();

      expect(limiter.getStatus().availableRequests).toBe(DEFAULT_RATE_LIMITS.maxRequestsPerMinute);
      expect(limiter.getStatus().availableTokens).toBe(DEFAULT_RATE_LIMITS.maxTokensPerMinute);
    });

    it('should merge custom configuration with defaults', () => {
      const limiter = new RateLimiter({ maxConcurrent: 10 });

      // Custom value
      expect(limiter.canProceed(1000)).toBe(true); // Should allow up to 10 concurrent

      // Default values should still apply
      expect(limiter.getStatus().availableRequests).toBe(DEFAULT_RATE_LIMITS.maxRequestsPerMinute);
    });

    it('should prune old records from sliding window', async () => {
      vi.useFakeTimers();

      const limiter = new RateLimiter();

      // Add a request
      await limiter.acquire(1000);
      expect(limiter.getStatus().requestsInWindow).toBe(1);

      // Fast-forward past 60 seconds
      await vi.advanceTimersByTimeAsync(70000);

      // Check status (which triggers pruning)
      const status = limiter.getStatus();

      // Old request should be pruned
      expect(status.requestsInWindow).toBe(0);

      vi.useRealTimers();
    });

    it('should handle multiple sequential requests', async () => {
      await limiter.acquire(1000);
      limiter.release();

      await limiter.acquire(2000);
      limiter.release();

      await limiter.acquire(1500);

      const status = limiter.getStatus();
      // All three requests happen within sliding window (60 seconds)
      // since no time passes between them
      expect(status.tokensInWindow).toBe(4500); // 1000 + 2000 + 1500
      expect(status.requestsInWindow).toBe(3);
      expect(status.activeRequests).toBe(1);
    });

    it('should calculate available requests correctly', async () => {
      const limiter = new RateLimiter({ maxRequestsPerMinute: 5 });

      expect(limiter.getStatus().availableRequests).toBe(5);

      await limiter.acquire(1000);
      expect(limiter.getStatus().availableRequests).toBe(4);

      await limiter.acquire(1000);
      expect(limiter.getStatus().availableRequests).toBe(3);
    });
  });
});
