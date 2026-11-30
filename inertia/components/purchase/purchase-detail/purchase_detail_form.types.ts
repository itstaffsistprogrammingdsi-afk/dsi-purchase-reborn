import type { PurchaseDetail, PurchaseRequestItem } from '#types/model.type'

export type PurchaseDetailFormPayload = {
  id?: string
  purchaseId: string
  productId: string
  qty: number
  invoiceNumber?: string
  paymentNumber?: string
  responsiblePersonId?: string
  targetWarehouseId?: string
  targetDivisionId?: string
  purchaseRequestItemId?: string
  fulfilledQty?: number
  supplierId?: string
  forwarderId?: string
  currency?: string
  pricePerUnit?: number
  totalUnitPrice?: number
  mouldPrice?: number
  mouldQty?: number
  totalMouldPrice?: number
  discount?: number
  shippingCost?: number
  totalPrice?: number
  code?: string
  cbmPerUnit?: number
  totalCbm?: number
}

export type PurchaseDetailFormValues = Omit<PurchaseDetailFormPayload, 'purchaseId' | 'id'> & {
  id?: string
  __productUnitName?: string
}

export type FulfillableItem = PurchaseRequestItem & {
  purchaseRequest: {
    requestNumber: string
    requesterWarehouseId: string
    requesterDivisionId: string
    requesterWarehouse?: { name?: string }
    requesterDivision?: { name?: string }
  }
}

export type PurchaseDetailFormProps = {
  existingDetail: PurchaseDetail | undefined
  onClose: () => void
}
