export const expiringGoodsPageUrl = '/reporting/expiring-goods'

export type ExpiringGoodsFilter = {
  warehouseId?: string
}

export type ExpiringGoodsSeverity = 'expired' | 'warning'

export type ExpiringGoodsRow = {
  warehouseId: string
  warehouseName: string
  warehouseCode?: string | null
  productId: string
  productName: string
  productCode?: string | null
  expiredDate: string
  totalQty: number
  storedQty: number
  allocatedQty: number
  daysUntilExpiry: number
  severity: ExpiringGoodsSeverity
}

export type ExpiringGoodsSummary = {
  generatedAt: string
  warningMonths: number
  thresholdDate: string
  totalQty: number
  expiredQty: number
  warningQty: number
  affectedWarehouses: number
  affectedProducts: number
}

export type ExpiringGoodsNotification = {
  severity: ExpiringGoodsSeverity | 'safe'
  title: string
  message: string
}

export type ExpiringGoodsPageProps = {
  filter: ExpiringGoodsFilter
  rows: ExpiringGoodsRow[]
  summary: ExpiringGoodsSummary
  notification: ExpiringGoodsNotification
}

export function cleanParams(values: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value)) as Record<
    string,
    string
  >
}
