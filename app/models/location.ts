import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class Location extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare type: 'import_movement' | 'local_movement' | 'warehouse'

  @column()
  declare name?: string

  @column()
  declare address?: string

  @column()
  declare sortOrder?: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
