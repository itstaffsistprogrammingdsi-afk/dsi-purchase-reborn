import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import Purchase from './purchase.js'
import Person from './person.js'
import Location from './location.js'
import QcRecord from './qc_record.js'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

export default class Qc extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare purchaseId: string

  @column()
  declare qcBy?: string

  @column()
  declare qcLocationId?: string

  @belongsTo(() => Purchase)
  declare purchase: BelongsTo<typeof Purchase>

  @belongsTo(() => Person, { foreignKey: 'qcBy' })
  declare inspector: BelongsTo<typeof Person>

  @belongsTo(() => Location)
  declare location: BelongsTo<typeof Location>

  @hasMany(() => QcRecord)
  declare records: HasMany<typeof QcRecord>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
