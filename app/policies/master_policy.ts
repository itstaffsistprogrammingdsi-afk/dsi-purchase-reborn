import User from '#models/user'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'

export default class MasterPolicy extends BasePolicy {
  private canManageMasterData(user: User): boolean {
    return user.role === UserRole.superadmin
  }

  view(user: User): AuthorizerResponse {
    return this.canManageMasterData(user)
  }

  create(user: User): AuthorizerResponse {
    return this.canManageMasterData(user)
  }

  edit(user: User, _record: unknown): AuthorizerResponse {
    return this.canManageMasterData(user)
  }

  delete(user: User, _record: unknown): AuthorizerResponse {
    return this.canManageMasterData(user)
  }
}
