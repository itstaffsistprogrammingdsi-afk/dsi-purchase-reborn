// app/middleware/request_timer_middleware.ts

import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class RequestTimerMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const start = performance.now()

    await next()

    const duration = performance.now() - start

    if (duration > 500) {
      ctx.logger.warn({
        method: ctx.request.method(),
        url: ctx.request.url(),
        status: ctx.response.getStatus(),
        duration: `${duration.toFixed(2)}ms`,
      })
    }
  }
}
