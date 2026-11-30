import User from '#models/user'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'

export default class PurchaseRequestPolicy extends BasePolicy {
  private canManagePurchaseRequests(user: User): boolean {
    return [
      UserRole.superadmin,
      UserRole.branch_warehouse_staff,
      UserRole.main_warehouse_supervisor,
    ].includes(user.role)
  }

  view(user: User): AuthorizerResponse {
    return [
      UserRole.superadmin,
      UserRole.branch_warehouse_staff,
      UserRole.main_warehouse_supervisor,
      UserRole.main_warehouse_staff,
    ].includes(user.role)
  }

  create(user: User): AuthorizerResponse {
    return this.canManagePurchaseRequests(user)
  }

  edit(user: User): AuthorizerResponse {
    return this.canManagePurchaseRequests(user)
  }

  approve(user: User): AuthorizerResponse {
    return this.canManagePurchaseRequests(user)
  }

  fullfillableItems(user: User): AuthorizerResponse {
    return [UserRole.superadmin, UserRole.procurement].includes(user.role)
  }
}
