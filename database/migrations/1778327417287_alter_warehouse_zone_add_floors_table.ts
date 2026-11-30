import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'warehouse_zones'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.integer('floor_number').defaultTo(1)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('floor_number')
    })
  }
}
