import { DateTime } from 'luxon'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import SupplierPurchase from './supplier_purchase.js'

export default class PurchaseBatch extends BaseModel {
  static table = 'purchase_batches'

  @column({ isPrimary: true }) declare id: string
  @column() declare batchNumber: string
  @column() declare purchaseType: 'import' | 'local'
  @column() declare country?: string | null
  @column.date() declare departureDate?: DateTime | null
  @column() declare exchangeRate?: number | null
  @column() declare targetCbm: number
  @column() declare grandTotalCbm: number

  @hasMany(() => SupplierPurchase) declare purchases: HasMany<typeof SupplierPurchase>

  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}
