import User from '#models/user'
import Purchase from '#models/purchase'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'

export default class PurchasePolicy extends BasePolicy {
  private canManagePurchase(user: User): boolean {
    return [UserRole.superadmin, UserRole.procurement].includes(user.role)
  }

  view(user: User): AuthorizerResponse {
    return this.canManagePurchase(user)
  }

  create(user: User): AuthorizerResponse {
    return this.canManagePurchase(user)
  }

  show(user: User, _purchase: Purchase): AuthorizerResponse {
    return this.canManagePurchase(user)
  }

  edit(user: User, _purchase: Purchase): AuthorizerResponse {
    return this.canManagePurchase(user)
  }

  delete(user: User, _purchase: Purchase): AuthorizerResponse {
    return this.canManagePurchase(user)
  }

  export(user: User, _purchase: Purchase): AuthorizerResponse {
    return this.canManagePurchase(user)
  }
}
