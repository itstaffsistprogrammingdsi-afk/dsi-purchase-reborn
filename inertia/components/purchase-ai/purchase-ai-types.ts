export type DraftPurchaseForm = {
  supplierId?: string
  supplierName?: string
  purchaseType: 'import' | 'local'
  purchaseBatchId?: string
  supplierInvoiceNumber?: string
  invoiceDate?: string
  currency: string
  exchangeRate?: number
  dueDate?: string
}

export type PurchaseMutationCallback = () => void
