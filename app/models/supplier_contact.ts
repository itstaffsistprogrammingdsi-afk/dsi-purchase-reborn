import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import Supplier from './supplier.js'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class SupplierContact extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare supplierId: string

  @column()
  declare name: string

  @column()
  declare description?: string

  @column()
  declare phone?: string

  @belongsTo(() => Supplier)
  declare supplier: BelongsTo<typeof Supplier>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
