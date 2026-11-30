import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import Purchase from './purchase.js'
import Supplier from './supplier.js'
import PurchaseInvoiceDetail from './purchase_invoice_detail.js'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { PurchaseInvoiceType } from '#types/enum.type'

export default class PurchaseInvoice extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseId: string

  @column()
  declare type: PurchaseInvoiceType

  @column()
  declare invoiceNumber: string

  @column()
  declare currency: string

  @column()
  declare invoiceDate: Date

  @column()
  declare isActive: boolean

  @column()
  declare supplierId?: string

  @column()
  declare grandTotalCbm?: number

  @column()
  declare exchangeRate?: number

  @column()
  declare totalAmount?: number

  @column()
  declare dueDate?: DateTime

  @belongsTo(() => Purchase)
  declare purchase: BelongsTo<typeof Purchase>

  @belongsTo(() => Supplier)
  declare supplier: BelongsTo<typeof Supplier>

  @hasMany(() => PurchaseInvoiceDetail)
  declare details: HasMany<typeof PurchaseInvoiceDetail>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
