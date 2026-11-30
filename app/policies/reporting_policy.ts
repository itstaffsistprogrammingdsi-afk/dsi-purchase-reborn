import User from '#models/user'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'
import { UserRole } from '#types/enum.type'
import { hasRole } from '../utils/policy_utils.js'

export default class ReportingPolicy extends BasePolicy {
  warehouseValue(user: User): AuthorizerResponse {
    return hasRole(user, [UserRole.superadmin])
  }

  branchSpending(user: User): AuthorizerResponse {
    return hasRole(user, [UserRole.superadmin])
  }

  expiringGoods(user: User): AuthorizerResponse {
    return hasRole(user, [
      UserRole.superadmin,
      UserRole.main_warehouse_staff,
      UserRole.main_warehouse_supervisor,
    ])
  }
}
