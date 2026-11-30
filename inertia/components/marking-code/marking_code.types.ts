import type {
  Image,
  MarkingCode,
  Product,
  Purchase,
  PurchaseDetail,
  Supplier,
  SupplierPurchase,
  Unit,
} from '#types/model.type'

export type PurchaseDetailRecord = PurchaseDetail & {
  purchase?: Purchase
  supplierPurchase?: SupplierPurchase
  product?: Product & { mainImage?: Image | null }
  unit?: Unit
  supplier?: Supplier
}

export type MarkingCodePurchaseOption = {
  id: string
  createdAt: string
  source?: 'supplier' | 'simple'
  purchaseNumber?: string
  internalNumber?: string
  supplierInvoiceNumber?: string | null
  supplier?: Supplier | null
  batch?: { batchNumber?: string }
}

export enum MarkingCodeCityCode {
  GZ = 'GZ',
  YW = 'YW',
}

export enum MarkingCodeShipmentMethod {
  SEA = 'SEA',
  AIR = 'AIR',
}

export type MarkingCodeFormValues = {
  cityCode: MarkingCodeCityCode
  shipmentMethod: MarkingCodeShipmentMethod
  cartonQty?: number
}

export type MarkingCodePayload = MarkingCodeFormValues & {
  purchaseDetailIds: string[]
}

export type MarkingCodeHistoryRecord = MarkingCode

export function enumToOptions<T extends Record<string, string>>(enumValue: T) {
  return Object.values(enumValue).map((value) => ({
    value,
    label: value,
  }))
}
