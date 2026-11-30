import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import MarkingCode from '#models/marking_code'
import Product from '#models/product'
import PurchaseDetail from '#models/purchase_detail'
import Supplier from '#models/supplier'

export default class MarkingCodeDetail extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare markingCodeId: string

  @column()
  declare purchaseDetailId: string

  @column()
  declare lineNo: number

  @column()
  declare qty?: number | null

  @column()
  declare totalCbm?: string | null

  @column()
  declare productId?: string | null

  @column()
  declare supplierId?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => MarkingCode)
  declare markingCode: BelongsTo<typeof MarkingCode>

  @belongsTo(() => PurchaseDetail)
  declare purchaseDetail: BelongsTo<typeof PurchaseDetail>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => Supplier)
  declare supplier: BelongsTo<typeof Supplier>
}
