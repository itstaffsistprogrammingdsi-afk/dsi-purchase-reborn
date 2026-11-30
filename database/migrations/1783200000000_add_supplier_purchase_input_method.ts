import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('supplier_purchases', (table) => {
      table.string('input_method', 16).notNullable().defaultTo('legacy')
    })
  }

  async down() {
    this.schema.alterTable('supplier_purchases', (table) => {
      table.dropColumn('input_method')
    })
  }
}
