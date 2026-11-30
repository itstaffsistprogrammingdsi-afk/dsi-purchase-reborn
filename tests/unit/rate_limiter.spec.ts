import { test } from '@japa/runner'
import { FixedWindowRateLimiter } from '#services/rate_limiter'

test.group('Rate limiter', () => {
  test('mengizinkan sampai batas lalu menolak', ({ assert }) => {
    let now = 1_000
    const limiter = new FixedWindowRateLimiter(() => now)
    const first = limiter.hit('user:1', 3, 60_000)
    const second = limiter.hit('user:1', 3, 60_000)
    const third = limiter.hit('user:1', 3, 60_000)
    const fourth = limiter.hit('user:1', 3, 60_000)

    assert.isTrue(first.allowed)
    assert.equal(first.remaining, 2)
    assert.equal(second.remaining, 1)
    assert.equal(third.remaining, 0)
    assert.isFalse(fourth.allowed)
    assert.equal(fourth.retryAfterMs, 60_000)
  })

  test('mengizinkan lagi setelah jendela berakhir', ({ assert }) => {
    let now = 0
    const limiter = new FixedWindowRateLimiter(() => now)
    limiter.hit('user:1', 1, 1_000)
    assert.isFalse(limiter.hit('user:1', 1, 1_000).allowed)

    now = 1_001
    const next = limiter.hit('user:1', 1, 1_000)
    assert.isTrue(next.allowed)
  })

  test('bucket berbeda tidak saling memengaruhi', ({ assert }) => {
    const limiter = new FixedWindowRateLimiter(() => 0)
    assert.isTrue(limiter.hit('read:user:1', 1, 1_000).allowed)
    assert.isFalse(limiter.hit('read:user:1', 1, 1_000).allowed)
    assert.isTrue(limiter.hit('write:user:1', 1, 1_000).allowed)
    assert.isTrue(limiter.hit('read:user:2', 1, 1_000).allowed)
  })

  test('reset menghapus bucket', ({ assert }) => {
    const limiter = new FixedWindowRateLimiter(() => 0)
    limiter.hit('user:1', 1, 1_000)
    assert.isFalse(limiter.hit('user:1', 1, 1_000).allowed)

    limiter.reset('user:1')
    assert.isTrue(limiter.hit('user:1', 1, 1_000).allowed)
  })
})
