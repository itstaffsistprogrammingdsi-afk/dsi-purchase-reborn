import User from '#models/user'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'

export default class MarkingCodePolicy extends BasePolicy {
  private canManageMarkingCodes(user: User): boolean {
    return [UserRole.superadmin, UserRole.procurement].includes(user.role)
  }

  view(user: User): AuthorizerResponse {
    return this.canManageMarkingCodes(user)
  }

  create(user: User): AuthorizerResponse {
    return this.canManageMarkingCodes(user)
  }

  download(user: User): AuthorizerResponse {
    return this.canManageMarkingCodes(user)
  }

  delete(user: User): AuthorizerResponse {
    return this.canManageMarkingCodes(user)
  }
}
