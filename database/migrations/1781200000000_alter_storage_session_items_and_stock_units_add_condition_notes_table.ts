import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected stockUnitTable = 'stock_units'
  protected storageSessionItemTable = 'storage_session_items'

  async up() {
    this.schema.alterTable(this.stockUnitTable, (table) => {
      table.text('condition_notes').nullable()
    })

    this.schema.alterTable(this.storageSessionItemTable, (table) => {
      table.text('condition_notes').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.storageSessionItemTable, (table) => {
      table.dropColumn('condition_notes')
    })

    this.schema.alterTable(this.stockUnitTable, (table) => {
      table.dropColumn('condition_notes')
    })
  }
}
