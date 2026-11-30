import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.table('product_categories', (table) => {
      table.string('code')
    })
    this.schema.table('warehouses', (table) => {
      table.string('code')
    })
    this.schema.table('divisions', (table) => {
      table.string('code')
    })
  }

  async down() {
    this.schema.table('product_categories', (table) => {
      table.dropColumn('code')
    })
    this.schema.table('warehouses', (table) => {
      table.dropColumn('code')
    })
    this.schema.table('divisions', (table) => {
      table.dropColumn('code')
    })
  }
}
