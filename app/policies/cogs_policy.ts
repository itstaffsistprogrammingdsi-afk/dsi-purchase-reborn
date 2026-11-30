import User from '#models/user'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'

export default class CogsPolicy extends BasePolicy {
  private canManageCogs(user: User): boolean {
    return [UserRole.superadmin, UserRole.cogs_staff].includes(user.role)
  }

  view(user: User): AuthorizerResponse {
    return this.canManageCogs(user)
  }

  create(user: User): AuthorizerResponse {
    return this.canManageCogs(user)
  }

  edit(user: User, _record: unknown): AuthorizerResponse {
    return this.canManageCogs(user)
  }

  delete(user: User, _record: unknown): AuthorizerResponse {
    return this.canManageCogs(user)
  }
}
