import { DateTime } from 'luxon'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import SupplierContact from './supplier_contact.js'
import type { HasMany } from '@adonisjs/lucid/types/relations'

export default class Supplier extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare name: string

  @column()
  declare code?: string

  @column()
  declare description?: string

  @column()
  declare address?: string

  @column()
  declare city?: string

  @column()
  declare currency?: string

  @hasMany(() => SupplierContact)
  declare contacts: HasMany<typeof SupplierContact>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
