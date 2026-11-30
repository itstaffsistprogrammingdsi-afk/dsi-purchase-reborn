import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected stockUnitsTable = 'stock_units'
  protected storageSessionsTable = 'storage_sessions'

  async up() {
    this.schema.table(this.stockUnitsTable, (table) => {
      table.date('expired_date').nullable()
    })

    this.schema.table(this.storageSessionsTable, (table) => {
      table.date('expired_date').nullable()
    })
  }

  async down() {
    this.schema.table(this.stockUnitsTable, (table) => {
      table.dropColumn('expired_date')
    })

    this.schema.table(this.storageSessionsTable, (table) => {
      table.dropColumn('expired_date')
    })
  }
}
