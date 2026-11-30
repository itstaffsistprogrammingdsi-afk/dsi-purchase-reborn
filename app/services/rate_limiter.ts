export type RateLimitResult = {
  allowed: boolean
  remaining: number
  resetAt: number
  retryAfterMs: number
}

type Bucket = {
  count: number
  resetAt: number
}

/**
 * Fixed-window limiter. Cukup untuk satu proses Node (deployment sumopod
 * memakai satu instance web). Untuk multi-instance, ganti dengan Redis.
 */
export class FixedWindowRateLimiter {
  private buckets = new Map<string, Bucket>()
  private hits = 0

  constructor(private now: () => number = () => Date.now()) {}

  hit(key: string, limit: number, windowMs: number): RateLimitResult {
    const current = this.now()
    let bucket = this.buckets.get(key)

    if (!bucket || current >= bucket.resetAt) {
      bucket = { count: 0, resetAt: current + windowMs }
      this.buckets.set(key, bucket)
    }

    if (bucket.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: bucket.resetAt,
        retryAfterMs: Math.max(0, bucket.resetAt - current),
      }
    }

    bucket.count += 1
    this.hits += 1
    if (this.hits % 500 === 0) this.prune(current)

    return {
      allowed: true,
      remaining: Math.max(0, limit - bucket.count),
      resetAt: bucket.resetAt,
      retryAfterMs: 0,
    }
  }

  reset(key?: string) {
    if (key) this.buckets.delete(key)
    else this.buckets.clear()
  }

  size() {
    return this.buckets.size
  }

  private prune(current: number) {
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= current) this.buckets.delete(key)
    }
  }
}

export const measureRateLimiter = new FixedWindowRateLimiter()
