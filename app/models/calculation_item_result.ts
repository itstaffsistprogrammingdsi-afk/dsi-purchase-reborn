import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { CalculationOwner } from '#types/enum.type'

export default class CalculationItemResult extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare itemId: string

  @column()
  declare ownerType: CalculationOwner

  @column()
  declare ownerId: string

  @column({
    consume(value) {
      return Number(value)
    },
  })
  declare value: number

  @column.dateTime()
  declare calculatedAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
