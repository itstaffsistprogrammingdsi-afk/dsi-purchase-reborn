import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'purchase_details'

  async up() {
    this.schema.table(this.tableName, (table) => {
      table.string('invoice_number')
      table.string('payment_number')
    })
  }

  async down() {
    this.schema.table(this.tableName, (table) => {
      table.dropColumn('payment_number')
      table.dropColumn('invoice_number')
    })
  }
}
