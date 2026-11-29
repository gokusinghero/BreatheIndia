/**
 * Sliding-window client-side rate limiter with optional minimum cooldown between requests.
 */

/** Configuration options for `RateLimiter`. */
export interface RateLimiterOptions {
  /** Maximum requests allowed within the sliding `windowMs` interval. */
  readonly maxRequests: number;
  /** Sliding window duration in milliseconds. */
  readonly windowMs: number;
  /** Minimum cooldown interval in milliseconds between consecutive requests. */
  readonly cooldownMs?: number;
}

/** Result returned when attempting to acquire a rate-limiter slot. */
export interface RateLimitDecision {
  /** True when the request is permitted to proceed immediately. */
  readonly allowed: boolean;
  /** Milliseconds remaining until the next request slot becomes available. */
  readonly retryAfterMs: number;
}

/** Sliding-window rate limiter with optional minimum cooldown between requests. */
export class RateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly cooldownMs: number;
  private timestamps: number[] = [];

  /**
   * Create a new sliding-window rate limiter instance.
   *
   * @param options - Sliding window size, request cap, and cooldown configuration.
   */
  constructor({ maxRequests, windowMs, cooldownMs = 0 }: RateLimiterOptions) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.cooldownMs = cooldownMs;
  }

  /**
   * Attempt to consume a request slot and report cooldown or window wait time if blocked.
   *
   * @param now - Current epoch timestamp in milliseconds.
   * @returns Decision indicating whether the request is allowed and retry wait time.
   */
  tryAcquire(now: number = Date.now()): RateLimitDecision {
    this.timestamps = this.timestamps.filter((t) => now - t < this.windowMs);
    const last = this.timestamps[this.timestamps.length - 1];
    if (last !== undefined && now - last < this.cooldownMs) {
      return { allowed: false, retryAfterMs: this.cooldownMs - (now - last) };
    }
    if (this.timestamps.length >= this.maxRequests) {
      const oldest = this.timestamps[0] ?? now;
      return { allowed: false, retryAfterMs: Math.max(0, this.windowMs - (now - oldest)) };
    }
    this.timestamps.push(now);
    return { allowed: true, retryAfterMs: 0 };
  }

  /**
   * Reset all recorded request timestamps.
   *
   * @returns Nothing.
   */
  reset(): void {
    this.timestamps = [];
  }
}
