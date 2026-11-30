import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected inboundItemTable = 'inbound_items'

  async up() {
    this.schema.alterTable(this.inboundItemTable, (table) => {
      table.dropColumn('condition_status')
    })
  }

  async down() {
    this.schema.alterTable(this.inboundItemTable, (table) => {
      table.text('condition_status').notNullable().defaultTo('good')
    })
  }
}
