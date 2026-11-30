import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, computed, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import PurchaseBatch from './purchase_batch.js'
import Supplier from './supplier.js'
import PurchaseDetail from './purchase_detail.js'
import PurchasePayment from './purchase_payment.js'
import AiPurchaseItem from './ai_purchase_item.js'
import SupplierPurchaseAttachment from './supplier_purchase_attachment.js'

export type SupplierPurchaseStatus = 'draft' | 'finalized' | 'cancelled'
export type SupplierPurchaseInputMethod = 'simple' | 'ai' | 'legacy'

export default class SupplierPurchase extends BaseModel {
  static table = 'supplier_purchases'

  @column({ isPrimary: true }) declare id: string
  @column() declare internalNumber: string
  @column() declare purchaseType: 'import' | 'local'
  @column() declare purchaseBatchId?: string | null
  @column() declare supplierId: string
  @column() declare supplierInvoiceNumber?: string | null
  @column.date() declare invoiceDate?: DateTime | null
  @column() declare currency: string
  @column() declare exchangeRate?: number | null
  @column.date() declare dueDate?: DateTime | null
  @column() declare status: SupplierPurchaseStatus
  @column() declare inputMethod: SupplierPurchaseInputMethod
  @column() declare totalAmount: number
  @column() declare totalPaid: number
  @column() declare additionalNote?: string | null
  @column.dateTime() declare finalizedAt?: DateTime | null

  @belongsTo(() => PurchaseBatch) declare batch: BelongsTo<typeof PurchaseBatch>
  @belongsTo(() => Supplier) declare supplier: BelongsTo<typeof Supplier>
  @hasMany(() => PurchaseDetail) declare details: HasMany<typeof PurchaseDetail>
  @hasMany(() => PurchasePayment) declare payments: HasMany<typeof PurchasePayment>
  @hasMany(() => AiPurchaseItem) declare aiItems: HasMany<typeof AiPurchaseItem>
  @hasMany(() => SupplierPurchaseAttachment)
  declare attachments: HasMany<typeof SupplierPurchaseAttachment>

  @computed()
  get paymentStatus(): 'unpaid' | 'partial' | 'paid' {
    const paid = Number(this.totalPaid ?? 0)
    const total = Number(this.totalAmount ?? 0)
    if (paid <= 0) return 'unpaid'
    return paid >= total ? 'paid' : 'partial'
  }

  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}
