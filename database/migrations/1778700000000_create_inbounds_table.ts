import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected inboundTable = 'inbounds'
  protected inboundItemTable = 'inbound_items'

  async up() {
    this.schema.createTable(this.inboundTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.string('inbound_number').notNullable().unique()

      table.uuid('warehouse_id').notNullable()
      table.string('source_type', 50).notNullable()
      table.uuid('source_id').nullable()

      table.uuid('received_by').notNullable()
      table.timestamp('received_at', { useTz: true }).notNullable()

      table.text('notes').nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.foreign('warehouse_id').references('id').inTable('warehouses')
      table.foreign('received_by').references('id').inTable('users')

      table.index(['warehouse_id'])
      table.index(['source_type', 'source_id'])
      table.index(['received_by'])
    })

    this.schema.createTable(this.inboundItemTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('inbound_id').notNullable()
      table.uuid('purchase_detail_id').notNullable()

      table.decimal('expected_qty', 14, 4).nullable()
      table.decimal('received_qty', 14, 4).notNullable()

      table.text('condition_status').notNullable()
      table.text('notes').nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.foreign('inbound_id').references('id').inTable(this.inboundTable).onDelete('CASCADE')
      table.foreign('purchase_detail_id').references('id').inTable('purchase_details')

      table.index(['inbound_id'])
      table.index(['purchase_detail_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.inboundItemTable)
    this.schema.dropTable(this.inboundTable)
  }
}
