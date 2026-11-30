import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'purchase_details'

  async up() {
    this.schema.table(this.tableName, (table) => {
      table.string('code')
      table.integer('purchase_detail_number')
    })
  }

  async down() {
    this.schema.table(this.tableName, (table) => {
      table.dropColumn('code')
      table.dropColumn('purchase_detail_number')
    })
  }
}
