import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import SupplierPurchase from './supplier_purchase.js'
import Product from './product.js'
import Image from './image.js'

export type AiPurchaseItemStatus = 'pending' | 'processing' | 'succeeded' | 'failed'

export default class AiPurchaseItem extends BaseModel {
  static table = 'ai_purchase_items'

  @column({ isPrimary: true }) declare id: string
  @column() declare supplierPurchaseId: string
  @column() declare frontImageId?: string | null
  @column() declare sideImageId?: string | null
  @column() declare backImageId?: string | null
  @column() declare leftImageId?: string | null
  @column() declare topImageId?: string | null
  @column() declare bottomImageId?: string | null
  @column() declare measurement?: Record<string, unknown> | null
  @column() declare selectedProductId?: string | null
  @column() declare qty: number
  @column() declare pricePerUnit: number
  @column() declare status: AiPurchaseItemStatus
  @column() declare aiResult?: Record<string, unknown> | null
  @column() declare editedResult?: Record<string, unknown> | null
  @column() declare errorMessage?: string | null
  @column() declare attemptCount: number
  @column.dateTime() declare nextAttemptAt?: DateTime | null
  @column() declare model?: string | null
  @column() declare responseId?: string | null
  @column() declare inputTokens?: number | null
  @column() declare outputTokens?: number | null
  @column.dateTime() declare startedAt?: DateTime | null
  @column.dateTime() declare finishedAt?: DateTime | null

  @belongsTo(() => SupplierPurchase) declare purchase: BelongsTo<typeof SupplierPurchase>
  @belongsTo(() => Product, { foreignKey: 'selectedProductId' })
  declare selectedProduct: BelongsTo<typeof Product>
  @belongsTo(() => Image, { foreignKey: 'frontImageId' }) declare frontImage: BelongsTo<
    typeof Image
  >
  @belongsTo(() => Image, { foreignKey: 'sideImageId' }) declare sideImage: BelongsTo<typeof Image>
  @belongsTo(() => Image, { foreignKey: 'backImageId' }) declare backImage: BelongsTo<typeof Image>
  @belongsTo(() => Image, { foreignKey: 'leftImageId' }) declare leftImage: BelongsTo<typeof Image>
  @belongsTo(() => Image, { foreignKey: 'topImageId' }) declare topImage: BelongsTo<typeof Image>
  @belongsTo(() => Image, { foreignKey: 'bottomImageId' }) declare bottomImage: BelongsTo<
    typeof Image
  >
  @hasMany(() => Image, { foreignKey: 'ownerId' }) declare photos: HasMany<typeof Image>

  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}
