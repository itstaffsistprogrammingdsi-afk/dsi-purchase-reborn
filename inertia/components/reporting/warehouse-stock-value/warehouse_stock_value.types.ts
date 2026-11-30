import { WarehouseType } from '#types/enum.type'

export const warehouseStockValuePageUrl = '/reporting/warehouse-stock-value'

export type WarehouseStockValueFilter = {
  warehouseId?: string
}

export type WarehouseStockValueItem = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  warehouseType: WarehouseType
  productId: string
  productName: string
  productCode?: string | null
  quantity: number
  unitPrice: number
  stockValue: number
  priceSource: 'basePrice' | 'branchPickupPrice'
}

export type WarehouseStockValueRow = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  warehouseType: WarehouseType
  totalProducts: number
  totalQuantity: number
  totalStockValue: number
  items: WarehouseStockValueItem[]
}

export type WarehouseStockValueSummary = {
  totalWarehouses: number
  totalProducts: number
  totalQuantity: number
  totalStockValue: number
}

export type WarehouseStockValuePageProps = {
  filter: WarehouseStockValueFilter
  rows: WarehouseStockValueRow[]
  summary: WarehouseStockValueSummary
}

export function cleanParams(values: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value)) as Record<
    string,
    string
  >
}
