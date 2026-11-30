import { DateTime } from 'luxon'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import PurchaseInvoice from './purchase_invoice.js'
import PurchaseDetail from './purchase_detail.js'
import type { HasMany } from '@adonisjs/lucid/types/relations'

export default class Purchase extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseNumber: string

  @column()
  declare purchaseType: 'import' | 'local'

  @column()
  declare country?: string

  @column()
  declare exchangeRate?: number | null

  @column()
  declare targetCbm?: number

  @column()
  declare grandTotalCbm?: number

  @column()
  declare batchNumber?: string

  @hasMany(() => PurchaseInvoice)
  declare invoices: HasMany<typeof PurchaseInvoice>

  @hasMany(() => PurchaseDetail)
  declare details: HasMany<typeof PurchaseDetail>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare updatedAt: DateTime
}
