import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany, hasOne } from '@adonisjs/lucid/orm'
import ProductCategory from './product_category.js'
import ProductType from './product_type.js'
import Image from './image.js'
import PurchaseDetail from './purchase_detail.js'
import type { BelongsTo, HasMany, HasOne } from '@adonisjs/lucid/types/relations'
import Unit from './unit.js'
import ProductComponent from './product_component.js'

export default class Product extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare name: string

  @column()
  declare code?: string

  @column()
  declare tradeName?: string

  @column()
  declare description?: string

  @column()
  declare lengthCm?: number

  @column()
  declare widthCm?: number

  @column()
  declare heightCm?: number

  @column()
  declare cbmPerUnit?: number

  @column()
  declare basePrice?: number

  @column()
  declare branchPickupPrice?: number

  @column()
  declare weightKg?: number

  @column()
  declare shape?: string | null

  @column()
  declare color?: string | null

  @column()
  declare categoryId: string

  @column()
  declare typeId?: string

  @column()
  declare allocation?: string

  @column()
  declare unitId?: string | null

  @belongsTo(() => ProductCategory, { foreignKey: 'categoryId' })
  declare category: BelongsTo<typeof ProductCategory>

  @belongsTo(() => ProductType, { foreignKey: 'typeId' })
  declare type: BelongsTo<typeof ProductType>

  @belongsTo(() => Unit, { foreignKey: 'unitId' })
  declare unit: BelongsTo<typeof Unit>

  @hasMany(() => PurchaseDetail)
  declare purchaseDetails: HasMany<typeof PurchaseDetail>

  @hasMany(() => ProductComponent)
  declare components: HasMany<typeof ProductComponent>

  @hasMany(() => Image, {
    foreignKey: 'ownerId',
    onQuery: (query) => query.where('owner_type', 'product'),
  })
  declare images: HasMany<typeof Image>

  @hasOne(() => Image, {
    foreignKey: 'ownerId',
    onQuery: (query) => {
      query.where('owner_type', 'product').where('is_primary', true)
    },
  })
  declare mainImage: HasOne<typeof Image>

  @hasOne(() => Image, {
    foreignKey: 'ownerId',
    onQuery: (query) => query.where('owner_type', 'product').where('role', 'front'),
  })
  declare frontImage: HasOne<typeof Image>

  @hasOne(() => Image, {
    foreignKey: 'ownerId',
    onQuery: (query) => query.where('owner_type', 'product').where('role', 'side'),
  })
  declare sideImage: HasOne<typeof Image>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
