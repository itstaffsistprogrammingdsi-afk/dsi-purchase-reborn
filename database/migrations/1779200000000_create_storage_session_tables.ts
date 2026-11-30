import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected stockUnitTable = 'stock_units'
  protected storageSessionTable = 'storage_sessions'
  protected storageSessionItemTable = 'storage_session_items'

  async up() {
    this.schema.createTable(this.stockUnitTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('inbound_item_id').notNullable()
      table.uuid('purchase_detail_id').notNullable()
      table.uuid('product_id').notNullable()
      table.uuid('warehouse_id').notNullable()
      table.uuid('warehouse_location_id').nullable()

      table.integer('piece_no').notNullable()
      table.string('qr_value').notNullable().unique()

      table.enum('condition_status', ['good', 'bad']).nullable()
      table.enum('status', ['issued', 'stored', 'cancelled']).notNullable().defaultTo('issued')

      table.timestamp('stored_at', { useTz: true }).nullable()
      table.uuid('stored_by').nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.foreign('inbound_item_id').references('id').inTable('inbound_items').onDelete('CASCADE')
      table
        .foreign('purchase_detail_id')
        .references('id')
        .inTable('purchase_details')
        .onDelete('CASCADE')
      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE')
      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE')
      table
        .foreign('warehouse_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('SET NULL')
      table.foreign('stored_by').references('id').inTable('users').onDelete('SET NULL')

      table.unique(['inbound_item_id', 'piece_no'])
      table.index(['inbound_item_id'])
      table.index(['purchase_detail_id'])
      table.index(['product_id'])
      table.index(['warehouse_id'])
      table.index(['warehouse_location_id'])
      table.index(['status'])
    })

    this.schema.createTable(this.storageSessionTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.string('session_number').notNullable().unique()

      table.uuid('warehouse_id').notNullable()
      table.uuid('warehouse_location_id').notNullable()

      table.enum('condition_status', ['good', 'bad']).notNullable()
      table.enum('status', ['draft', 'submitted', 'cancelled']).notNullable().defaultTo('draft')

      table.text('notes').nullable()

      table.uuid('started_by').notNullable()
      table.timestamp('started_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.uuid('submitted_by').nullable()
      table.timestamp('submitted_at', { useTz: true }).nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE')
      table
        .foreign('warehouse_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('CASCADE')
      table.foreign('started_by').references('id').inTable('users').onDelete('CASCADE')
      table.foreign('submitted_by').references('id').inTable('users').onDelete('SET NULL')

      table.index(['warehouse_id'])
      table.index(['warehouse_location_id'])
      table.index(['status'])
    })

    this.schema.createTable(this.storageSessionItemTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('storage_session_id').notNullable()
      table.uuid('stock_unit_id').notNullable()
      table.uuid('product_id').notNullable()
      table.uuid('purchase_detail_id').notNullable()
      table.string('qr_value').notNullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table
        .foreign('storage_session_id')
        .references('id')
        .inTable(this.storageSessionTable)
        .onDelete('CASCADE')
      table
        .foreign('stock_unit_id')
        .references('id')
        .inTable(this.stockUnitTable)
        .onDelete('CASCADE')
      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE')
      table
        .foreign('purchase_detail_id')
        .references('id')
        .inTable('purchase_details')
        .onDelete('CASCADE')

      table.unique(['storage_session_id', 'stock_unit_id'])
      table.index(['storage_session_id'])
      table.index(['stock_unit_id'])
      table.index(['qr_value'])
    })
  }

  async down() {
    this.schema.dropTable(this.storageSessionItemTable)
    this.schema.dropTable(this.storageSessionTable)
    this.schema.dropTable(this.stockUnitTable)
  }
}
