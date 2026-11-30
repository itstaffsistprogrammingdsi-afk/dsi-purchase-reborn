import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Qc extends BaseSchema {
  protected tableName = 'qc'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('purchase_id').notNullable()
      table.date('date')

      table.uuid('qc_by')
      table.uuid('qc_location_id')

      table.text('notes')

      table.timestamp('created_at', { useTz: true })

      table.foreign('purchase_id').references('purchases.id').onDelete('CASCADE')
      table.foreign('qc_by').references('persons.id')
      table.foreign('qc_location_id').references('locations.id')
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
