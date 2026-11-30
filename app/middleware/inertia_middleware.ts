import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import BaseInertiaMiddleware from '@adonisjs/inertia/inertia_middleware'
import { getNavigationAuthorization } from '#services/navigation_authorization'

export default class InertiaMiddleware extends BaseInertiaMiddleware {
  share(ctx: HttpContext) {
    const { session, auth } = ctx as Partial<HttpContext>

    return {
      errors: ctx.inertia.always(this.getValidationErrors(ctx)),
      flash: ctx.inertia.always({
        error: session?.flashMessages.get('error'),
        success: session?.flashMessages.get('success'),
      }),
      auth: ctx.inertia.always({
        user: auth?.user
          ? {
              id: auth.user.id,
              fullName: auth.user.fullName,
              username: auth.user.username,
              role: auth.user.role,
              createdAt: auth.user.createdAt.toISO() ?? '',
              updatedAt: auth.user.updatedAt?.toISO() ?? null,
            }
          : null,
        navigation: getNavigationAuthorization(auth?.user ?? null),
      }),
    }
  }

  async handle(ctx: HttpContext, next: NextFn) {
    await this.init(ctx)
    const output = await next()
    this.dispose(ctx)
    return output
  }
}

declare module '@adonisjs/inertia/types' {
  type MiddlewareSharedProps = import('@adonisjs/inertia/types').InferSharedProps<InertiaMiddleware>

  export interface SharedProps extends MiddlewareSharedProps {}
}
