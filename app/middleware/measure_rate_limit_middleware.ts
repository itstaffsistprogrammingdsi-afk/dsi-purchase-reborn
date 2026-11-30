import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { measureRateLimiter } from '#services/rate_limiter'

const WINDOW_MS = 60_000
const READ_LIMIT = 120
const WRITE_LIMIT = 30

export default class MeasureRateLimitMiddleware {
  async handle({ request, response, auth }: HttpContext, next: NextFn) {
    const key = auth.user?.id ?? request.ip()
    const isRead = ['GET', 'HEAD', 'OPTIONS'].includes(request.method())
    const limit = isRead ? READ_LIMIT : WRITE_LIMIT
    const result = measureRateLimiter.hit(`${isRead ? 'read' : 'write'}:${key}`, limit, WINDOW_MS)

    response.header('X-RateLimit-Limit', String(limit))
    response.header('X-RateLimit-Remaining', String(result.remaining))
    response.header('X-RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)))

    if (!result.allowed) {
      response.header('Retry-After', String(Math.max(1, Math.ceil(result.retryAfterMs / 1000))))
      return response.status(429).send({
        message: 'Terlalu banyak permintaan pengukuran. Coba lagi beberapa saat.',
      })
    }

    await next()
  }
}
