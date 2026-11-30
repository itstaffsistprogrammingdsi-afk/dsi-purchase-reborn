import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'stock_movements'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.uuid('created_by').nullable().after('reference_id')

      table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL')

      table.index(['created_by'])
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropForeign(['created_by'])
      table.dropIndex(['created_by'])
      table.dropColumn('created_by')
    })
  }
}
