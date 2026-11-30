export type PurchaseRequestStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'fulfilled'
  | 'cancelled'

export type PurchaseRequestItemForm = {
  id?: string
  productId: string
  requestedQty: number
  approvedQty?: number
  fulfilledQty?: number
  notes?: string
}

export type PurchaseRequestFormType = {
  id?: string
  requesterWarehouseId: string
  sourceWarehouseId: string
  requesterDivisionId: string
  status: PurchaseRequestStatus
  notes?: string
  items: PurchaseRequestItemForm[]
}

export type PurchaseRequestListItem = PurchaseRequestFormType & {
  id: string
  requestNumber: string
  requestedById?: string | null
  approvedById?: string | null
  requestedBy?: string | null
  approvedBy?: string | null
  requestedAt?: string
  approvedAt?: string | null
  createdAt: string
}
