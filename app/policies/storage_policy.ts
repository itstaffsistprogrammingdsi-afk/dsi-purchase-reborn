import User from '#models/user'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'

export default class StoragePolicy extends BasePolicy {
  private canManageStorage(user: User): boolean {
    return [
      UserRole.superadmin,
      UserRole.main_warehouse_staff,
      UserRole.main_warehouse_supervisor,
      UserRole.branch_warehouse_staff,
    ].includes(user.role)
  }

  view(user: User): AuthorizerResponse {
    return this.canManageStorage(user)
  }

  create(user: User): AuthorizerResponse {
    return this.canManageStorage(user)
  }

  edit(user: User): AuthorizerResponse {
    return this.canManageStorage(user)
  }

  delete(user: User): AuthorizerResponse {
    return this.canManageStorage(user)
  }

  submit(user: User): AuthorizerResponse {
    return this.canManageStorage(user)
  }
}
