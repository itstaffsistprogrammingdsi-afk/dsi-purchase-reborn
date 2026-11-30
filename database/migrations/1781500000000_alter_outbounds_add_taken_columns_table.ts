import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'outbounds'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('taken_by').nullable()
      table.string('taker_app').nullable()
      table.string('taker_code').nullable()
      table.timestamp('taken_at', { useTz: true }).nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('taken_by')
      table.dropColumn('taker_app')
      table.dropColumn('taker_code')
      table.dropColumn('taken_at')
    })
  }
}
