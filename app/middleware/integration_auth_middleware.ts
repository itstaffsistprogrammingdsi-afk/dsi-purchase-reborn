import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { Authenticators } from '@adonisjs/auth/types'
import { timingSafeEqual } from 'node:crypto'

export default class IntegrationAuthMiddleware {
  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      guards?: (keyof Authenticators)[]
    } = {}
  ) {
    const providedKey = this.extractApiKey(ctx)
    const expectedKey = env.get('INTEGRATION_API_KEY')

    if (providedKey && this.keysMatch(providedKey, expectedKey)) {
      return next()
    }

    try {
      await ctx.auth.authenticateUsing(options.guards)
      return next()
    } catch {
      return ctx.response.unauthorized({
        message: 'Unauthorized',
      })
    }
  }

  private extractApiKey(ctx: HttpContext) {
    const apiKeyHeader = ctx.request.header('x-api-key')?.trim()
    if (apiKeyHeader) {
      return apiKeyHeader
    }

    const authorizationHeader = ctx.request.header('authorization')?.trim()
    if (!authorizationHeader) {
      return null
    }

    const [scheme, token] = authorizationHeader.split(' ')
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return null
    }

    return token.trim()
  }

  private keysMatch(providedKey: string, expectedKey: string) {
    const providedBuffer = Buffer.from(providedKey)
    const expectedBuffer = Buffer.from(expectedKey)

    if (providedBuffer.length !== expectedBuffer.length) {
      return false
    }

    return timingSafeEqual(providedBuffer, expectedBuffer)
  }
}
