import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'products'

  async up() {
    this.schema.table(this.tableName, (table) => {
      table.decimal('base_price', 15, 2).defaultTo(0)
      table.decimal('branch_pickup_price', 15, 2).defaultTo(0)
    })
  }

  async down() {
    this.schema.table(this.tableName, (table) => {
      table.dropColumn('base_price')
      table.dropColumn('branch_pickup_price')
    })
  }
}
