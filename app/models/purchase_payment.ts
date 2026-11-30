import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import PurchaseInvoice from './purchase_invoice.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { PaymentMethod } from '#types/enum.type'
import SupplierPurchase from './supplier_purchase.js'

export default class PurchasePayment extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare paymentNumber: string

  @column()
  declare purchaseInvoiceId: string

  @column()
  declare supplierPurchaseId?: string | null

  @column.date()
  declare paymentDate: DateTime

  @column()
  declare method: PaymentMethod

  @column()
  declare fromAccountId?: string

  @column()
  declare toAccountId?: string

  @column()
  declare currency: string

  @column()
  declare exchangeRate?: number

  @column()
  declare amount: number

  @column()
  declare baseAmount?: number | null

  @column()
  declare notes?: string

  @belongsTo(() => PurchaseInvoice)
  declare invoice: BelongsTo<typeof PurchaseInvoice>

  @belongsTo(() => SupplierPurchase)
  declare supplierPurchase: BelongsTo<typeof SupplierPurchase>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
