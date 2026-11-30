import User from '#models/user'
import { UserRole } from '#types/enum.type'
import { loginValidator } from '#validators/auth'
import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@vinejs/vine'

export default class AuthController {
  async loginView({ inertia }: HttpContext) {
    return inertia.render('auth/login', {})
  }

  async login({ auth, request, response }: HttpContext) {
    const { username, password } = await request.validateUsing(loginValidator)

    try {
      const user = await User.verifyCredentials(username, password)

      await auth.use('web').login(user)

      return response.redirect(this.getRedirectPath(user))
    } catch (error) {
      throw new errors.E_VALIDATION_ERROR([
        {
          field: 'username',
          message: 'Invalid Credentials',
          rule: 'invalid',
        },
      ])
    }
  }

  async logout({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    response.redirect('/login')
  }

  private getRedirectPath(user: User) {
    switch (user.role) {
      case UserRole.cogs_staff:
        return '/calculation-results'
      case UserRole.branch_warehouse_staff:
        return '/purchase-requests'
      case UserRole.superadmin:
      case UserRole.procurement:
        return '/purchase'
      case UserRole.main_warehouse_staff:
        return '/inbound'
      case UserRole.main_warehouse_supervisor:
        return '/purchase-requests'
      default:
        return '/login'
    }
  }
}
