import { BaseSchema } from '@adonisjs/lucid/schema'

export default class QcRecords extends BaseSchema {
  protected tableName = 'qc_records'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('qc_id').notNullable()
      table.uuid('purchase_detail_id').notNullable()

      table.string('qc_result')

      table.integer('qty_pass')
      table.integer('qty_repair')
      table.integer('qty_broken')

      table.integer('total_qc')
      table.integer('purchase_difference')

      table.text('notes')

      table.timestamp('created_at', { useTz: true })

      table.foreign('qc_id').references('qc.id').onDelete('CASCADE')
      table.foreign('purchase_detail_id').references('purchase_details.id')
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
