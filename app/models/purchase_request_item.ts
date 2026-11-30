import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Product from '#models/product'
import PurchaseRequest from '#models/purchase_request'
import PurchaseDetail from '#models/purchase_detail'

export default class PurchaseRequestItem extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseRequestId: string

  @column()
  declare productId: string

  @column()
  declare requestedQty: number

  @column()
  declare approvedQty: number

  @column()
  declare fulfilledQty: number

  @column()
  declare fullfilledByPurchaseDetailId?: string | null

  @column()
  declare notes?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => PurchaseRequest)
  declare purchaseRequest: BelongsTo<typeof PurchaseRequest>

  @belongsTo(() => Product)
  declare product: BelongsTo<typeof Product>

  @belongsTo(() => PurchaseDetail, { foreignKey: 'fullfilledByPurchaseDetailId' })
  declare fulfilledByPurchaseDetail: BelongsTo<typeof PurchaseDetail>
}
