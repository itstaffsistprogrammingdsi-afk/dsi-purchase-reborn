import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import SupplierPurchase from './supplier_purchase.js'

export default class SupplierPurchaseAttachment extends BaseModel {
  @column({ isPrimary: true }) declare id: string
  @column() declare supplierPurchaseId: string
  @column() declare name: string
  @column() declare path: string
  @column() declare mimeType?: string | null
  @column() declare size: number

  @belongsTo(() => SupplierPurchase)
  declare supplierPurchase: BelongsTo<typeof SupplierPurchase>

  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}
