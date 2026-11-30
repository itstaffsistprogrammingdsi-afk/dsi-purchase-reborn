import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'measurement_sessions'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.jsonb('ar_measurement').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('ar_measurement')
    })
  }
}
