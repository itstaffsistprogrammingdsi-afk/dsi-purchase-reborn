import User from '#models/user'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'

export default class InboundPolicy extends BasePolicy {
  private canManageInbound(user: User): boolean {
    return [
      UserRole.superadmin,
      UserRole.main_warehouse_staff,
      UserRole.main_warehouse_supervisor,
    ].includes(user.role)
  }

  view(user: User): AuthorizerResponse {
    return this.canManageInbound(user)
  }

  create(user: User): AuthorizerResponse {
    return this.canManageInbound(user)
  }

  export(user: User): AuthorizerResponse {
    return this.canManageInbound(user)
  }

  print(user: User): AuthorizerResponse {
    return this.canManageInbound(user)
  }

  delete(user: User): AuthorizerResponse {
    return this.canManageInbound(user)
  }
}
