// Zero-dependency Rate Limiters in Node.js 22 LTS (ESM)
// Compares a naive Fixed Window counter against a monotonic Token Bucket.

const NS_PER_SEC = 1_000_000_000n;

/**
 * Naive Fixed Window Counter:
 * Resets count at hard clock boundaries, allowing up to 2x burst across edges.
 */
export class FixedWindowLimiter {
  constructor({ limit, windowSec, nowNs = () => process.hrtime.bigint() }) {
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new RangeError('limit must be a positive integer');
    }
    if (!Number.isFinite(windowSec) || windowSec <= 0) {
      throw new RangeError('windowSec must be a positive number');
    }
    this.limit = limit;
    this.windowNs = BigInt(Math.round(windowSec * 1_000_000_000));
    this.nowNs = nowNs;
    this.windowId = -1n;
    this.count = 0;
  }

  consume() {
    const currentWindow = this.nowNs() / this.windowNs;
    if (currentWindow !== this.windowId) {
      this.windowId = currentWindow;
      this.count = 0;
    }

    if (this.count < this.limit) {
      this.count += 1;
      return {
        allowed: true,
        remaining: this.limit - this.count,
        retryAfterSec: 0,
      };
    }

    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil(Number(this.windowNs) / 1_000_000_000),
    };
  }
}

/**
 * Production-Style Monotonic Token Bucket:
 * - Uses process.hrtime.bigint() so NTP / wall-clock jumps never break refills.
 * - Lazy refill on consume() avoids per-key setInterval timer overhead.
 * - Computes RFC 9110 integer Retry-After seconds on HTTP 429 rejection.
 */
export class TokenBucket {
  constructor({
    capacity,
    refillRatePerSec,
    nowNs = () => process.hrtime.bigint(),
  }) {
    if (!Number.isFinite(capacity) || capacity <= 0) {
      throw new RangeError('capacity must be a positive number');
    }
    if (!Number.isFinite(refillRatePerSec) || refillRatePerSec <= 0) {
      throw new RangeError('refillRatePerSec must be a positive number');
    }

    this.capacity = capacity;
    this.refillRatePerSec = refillRatePerSec;
    this.nowNs = nowNs;
    this.tokens = capacity;
    this.lastRefillNs = this.nowNs();
    this.lastAccessNs = this.lastRefillNs;
  }

  #refill(currentNs) {
    const elapsedNs = currentNs - this.lastRefillNs;
    if (elapsedNs <= 0n) {
      return;
    }

    const elapsedSec = Number(elapsedNs) / Number(NS_PER_SEC);
    const addedTokens = elapsedSec * this.refillRatePerSec;
    this.tokens = Math.min(this.capacity, this.tokens + addedTokens);
    this.lastRefillNs = currentNs;
  }

  consume(cost = 1) {
    if (!Number.isFinite(cost) || cost <= 0) {
      throw new RangeError('cost must be a positive number');
    }

    const currentNs = this.nowNs();
    this.lastAccessNs = currentNs;
    this.#refill(currentNs);

    if (this.tokens >= cost) {
      this.tokens -= cost;
      return {
        allowed: true,
        remaining: Math.floor(this.tokens),
        retryAfterSec: 0,
      };
    }

    const deficit = cost - this.tokens;
    const retryAfterSec = Math.ceil(deficit / this.refillRatePerSec);
    return {
      allowed: false,
      remaining: Math.floor(this.tokens),
      retryAfterSec,
    };
  }
}

/**
 * Per-API-Key Multi-Tenant Gateway Limiter with idle eviction.
 */
export class ApiKeyRateLimiter {
  constructor({
    capacity,
    refillRatePerSec,
    nowNs = () => process.hrtime.bigint(),
  }) {
    this.capacity = capacity;
    this.refillRatePerSec = refillRatePerSec;
    this.nowNs = nowNs;
    this.buckets = new Map();
  }

  check(apiKey, cost = 1) {
    let bucket = this.buckets.get(apiKey);
    if (!bucket) {
      bucket = new TokenBucket({
        capacity: this.capacity,
        refillRatePerSec: this.refillRatePerSec,
        nowNs: this.nowNs,
      });
      this.buckets.set(apiKey, bucket);
    }
    return bucket.consume(cost);
  }

  pruneIdle(maxIdleSec) {
    const cutoffNs =
      this.nowNs() - BigInt(Math.round(maxIdleSec * 1_000_000_000));
    let removed = 0;

    for (const [apiKey, bucket] of this.buckets.entries()) {
      if (bucket.lastAccessNs < cutoffNs) {
        this.buckets.delete(apiKey);
        removed += 1;
      }
    }
    return removed;
  }
}
