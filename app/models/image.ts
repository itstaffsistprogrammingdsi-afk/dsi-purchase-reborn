import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { ImageOwnerType } from '#types/enum.type'

export default class Image extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare ownerType: ImageOwnerType

  @column()
  declare ownerId: string

  @column()
  declare path: string

  @column()
  declare sortOrder: number

  @column()
  declare isPrimary: boolean

  @column()
  declare role: 'front' | 'side' | 'other'

  @column()
  declare photoType?: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
