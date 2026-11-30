import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export type MeasurementReferenceKind = 'rect' | 'line'

export default class MeasurementReference extends BaseModel {
  static table = 'measurement_references'

  @column({ isPrimary: true }) declare id: string
  @column() declare name: string
  @column() declare kind: MeasurementReferenceKind
  @column() declare widthMm: number | null
  @column() declare heightMm: number | null
  @column() declare lengthMm: number | null
  @column() declare thicknessMm: number | null
  @column({
    prepare: (value: unknown) => JSON.stringify(value ?? []),
    consume: (value: unknown) => {
      if (Array.isArray(value)) return value
      if (typeof value === 'string') {
        try {
          return JSON.parse(value)
        } catch {
          return []
        }
      }
      return []
    },
  })
  declare calibrationAxes: string[] | null
  @column() declare isFlat: boolean
  @column() declare isVerified: boolean
  @column() declare isFavorite: boolean
  @column() declare isActive: boolean
  @column() declare notes: string | null
  @column() declare createdBy: string | null
  @column.dateTime() declare lastUsedAt: DateTime | null

  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime
}
