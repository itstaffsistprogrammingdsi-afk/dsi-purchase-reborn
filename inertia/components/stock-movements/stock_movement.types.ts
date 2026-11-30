import { MovementType, StockMovementRefType } from '#types/enum.type'
import {
  Product,
  StockMovement,
  User,
  Warehouse,
  WarehouseLocation,
  WarehouseZone,
} from '#types/model.type'
import type { PaginatedResponse } from '#types/lucid.type'
// import type { FormDataConvertible } from '@inertiajs/core'

export const stockMovementPageUrl = '/stock-movements'

export type MovementFilter = {
  productId?: string
  warehouseId?: string
  movementType?: MovementType
  referenceType?: StockMovementRefType
  dateFrom?: string
  dateTo?: string
}

export type StockMovementRecord = StockMovement & {
  product?: Product
  warehouse?: Warehouse
  fromLocation?: WarehouseLocation & { zone?: WarehouseZone }
  toLocation?: WarehouseLocation & { zone?: WarehouseZone }
  creator?: User
}

export type StockMovementSummary = {
  totalMovements: number
  totalQuantity: number
  purchaseIn: number
  transferIn: number
  transferOut: number
  adjustment: number
}

export type StockMovementPageProps = {
  data: PaginatedResponse<StockMovementRecord>
  filter: MovementFilter
  summary: StockMovementSummary
}

export const movementLabels: Record<string, string> = {
  [MovementType.purchase_in]: 'Purchase In',
  [MovementType.transfer_in]: 'Transfer In',
  [MovementType.transfer_out]: 'Transfer Out',
  [MovementType.adjustment]: 'Adjustment',
}

export const movementColors: Record<string, string> = {
  [MovementType.purchase_in]: 'green',
  [MovementType.transfer_in]: 'blue',
  [MovementType.transfer_out]: 'red',
  [MovementType.adjustment]: 'purple',
}

export function cleanParams(values: Record<string, any>) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ) as Record<string, any>
}
