import User from '#models/user'
import { UserRole } from '#types/enum.type'

export type NavigationPermissionKey =
  | 'dashboard'
  | 'master'
  | 'purchaseRequests'
  | 'purchase'
  | 'purchaseAi'
  | 'purchaseBatches'
  | 'purchaseTracking'
  | 'markingCodes'
  | 'inbound'
  | 'storage'
  | 'warehouses'
  | 'stocks'
  | 'outbound'
  | 'stockMovements'
  | 'reports'
  | 'calculationResults'
  | 'warehouseValue'
  | 'branchSpending'
  | 'expiringGoods'
  | 'docs'

export type NavigationAuthorization = Record<NavigationPermissionKey, boolean>

function hasRole(user: User | null, roles: UserRole[]) {
  return user ? roles.includes(user.role) : false
}

export function getNavigationAuthorization(user: User | null): NavigationAuthorization {
  const canManageMaster = hasRole(user, [UserRole.superadmin])
  const canManagePurchases = hasRole(user, [UserRole.superadmin, UserRole.procurement])
  const canManagePurchaseRequests = hasRole(user, [
    UserRole.superadmin,
    UserRole.main_warehouse_supervisor,
    UserRole.branch_warehouse_staff,
  ])
  const canManageInbound = hasRole(user, [
    UserRole.superadmin,
    UserRole.main_warehouse_staff,
    UserRole.main_warehouse_supervisor,
  ])
  const canManageStorage = hasRole(user, [
    UserRole.superadmin,
    UserRole.main_warehouse_staff,
    UserRole.main_warehouse_supervisor,
  ])
  const canManageCogs = hasRole(user, [UserRole.superadmin, UserRole.cogs_staff])
  const canViewReports = hasRole(user, [
    UserRole.superadmin,
    UserRole.main_warehouse_staff,
    UserRole.main_warehouse_supervisor,
  ])
  const canViewFinancialReporting = hasRole(user, [UserRole.superadmin])
  const canViewExpGoods = hasRole(user, [
    UserRole.superadmin,
    UserRole.main_warehouse_staff,
    UserRole.main_warehouse_supervisor,
  ])

  return {
    dashboard: Boolean(user),
    master: canManageMaster,
    purchaseRequests: canManagePurchaseRequests,
    purchase: canManagePurchases,
    purchaseAi: canManagePurchases,
    purchaseBatches: canManagePurchases,
    purchaseTracking: canManagePurchases,
    markingCodes: canManagePurchases,
    inbound: canManageInbound,
    storage: canManageStorage,
    warehouses: canManageStorage,
    stocks: canManageStorage,
    outbound: canManageStorage,
    stockMovements: canManageStorage,
    reports: canViewReports,
    calculationResults: canManageCogs,
    warehouseValue: canViewFinancialReporting,
    branchSpending: canViewFinancialReporting,
    expiringGoods: canViewExpGoods,
    docs: true,
  }
}
