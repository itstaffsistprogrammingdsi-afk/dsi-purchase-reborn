import { BaseSchema } from '@adonisjs/lucid/schema'

export default class PurchaseDetailMovements extends BaseSchema {
  protected tableName = 'purchase_detail_movements'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('purchase_detail_id').notNullable()
      table.uuid('location_id').notNullable()

      table.date('date')
      table.uuid('created_by')

      table.timestamp('created_at', { useTz: true })

      table.foreign('purchase_detail_id').references('purchase_details.id').onDelete('CASCADE')

      table.foreign('location_id').references('locations.id')
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
