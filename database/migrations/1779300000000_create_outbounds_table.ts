import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected outboundsTable = 'outbounds'
  protected outboundItemsTable = 'outbound_items'
  protected outboundItemUnitsTable = 'outbound_item_units'
  protected stockUnitsTable = 'stock_units'

  async up() {
    this.schema.createTable(this.outboundsTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table.string('outbound_number').notNullable().unique()

      table.uuid('source_warehouse_id').notNullable()
      table.uuid('destination_warehouse_id').notNullable()
      table.uuid('purchase_request_id').nullable()

      table.enum('status', ['draft', 'submitted', 'cancelled']).notNullable().defaultTo('draft')
      table.text('notes').nullable()

      table.uuid('created_by').nullable()
      table.uuid('shipped_by').nullable()
      table.timestamp('shipped_at', { useTz: true }).nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table
        .foreign('source_warehouse_id')
        .references('id')
        .inTable('warehouses')
        .onDelete('RESTRICT')
      table
        .foreign('destination_warehouse_id')
        .references('id')
        .inTable('warehouses')
        .onDelete('RESTRICT')
      table
        .foreign('purchase_request_id')
        .references('id')
        .inTable('purchase_requests')
        .onDelete('SET NULL')
      table.foreign('created_by').references('id').inTable('users').onDelete('SET NULL')
      table.foreign('shipped_by').references('id').inTable('users').onDelete('SET NULL')

      table.index(['status'])
      table.index(['source_warehouse_id'])
      table.index(['destination_warehouse_id'])
      table.index(['purchase_request_id'])
    })

    this.schema.createTable(this.outboundItemsTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('outbound_id').notNullable()
      table.uuid('product_id').notNullable()
      table.uuid('purchase_request_item_id').nullable()

      table.decimal('requested_qty_snapshot', 14, 4).notNullable().defaultTo(0)
      table.decimal('planned_qty', 14, 4).notNullable().defaultTo(0)
      table.decimal('shipped_qty', 14, 4).notNullable().defaultTo(0)

      table.text('variance_reason').nullable()
      table.text('notes').nullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table.foreign('outbound_id').references('id').inTable(this.outboundsTable).onDelete('CASCADE')
      table.foreign('product_id').references('id').inTable('products').onDelete('RESTRICT')
      table
        .foreign('purchase_request_item_id')
        .references('id')
        .inTable('purchase_request_items')
        .onDelete('SET NULL')

      table.index(['outbound_id'])
      table.index(['product_id'])
      table.index(['purchase_request_item_id'])
    })

    this.schema.createTable(this.outboundItemUnitsTable, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('outbound_item_id').notNullable()
      table.uuid('stock_unit_id').notNullable()
      table.uuid('warehouse_location_id').notNullable()
      table.string('qr_value').notNullable()

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).defaultTo(this.now())

      table
        .foreign('outbound_item_id')
        .references('id')
        .inTable(this.outboundItemsTable)
        .onDelete('CASCADE')
      table
        .foreign('stock_unit_id')
        .references('id')
        .inTable(this.stockUnitsTable)
        .onDelete('RESTRICT')
      table
        .foreign('warehouse_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('RESTRICT')

      table.unique(['stock_unit_id'])
      table.unique(['outbound_item_id', 'stock_unit_id'])
      table.index(['outbound_item_id'])
      table.index(['qr_value'])
    })

    await this.db.rawQuery(`
      ALTER TABLE ${this.stockUnitsTable}
      DROP CONSTRAINT IF EXISTS ${this.stockUnitsTable}_status_check
    `)

    await this.db.rawQuery(`
      ALTER TABLE ${this.stockUnitsTable}
      ADD CONSTRAINT ${this.stockUnitsTable}_status_check
      CHECK (status IN ('issued', 'stored', 'allocated', 'shipped', 'cancelled'))
    `)
  }

  async down() {
    await this.db.rawQuery(`
      ALTER TABLE ${this.stockUnitsTable}
      DROP CONSTRAINT IF EXISTS ${this.stockUnitsTable}_status_check
    `)

    await this.db.rawQuery(`
      ALTER TABLE ${this.stockUnitsTable}
      ADD CONSTRAINT ${this.stockUnitsTable}_status_check
      CHECK (status IN ('issued', 'stored', 'cancelled'))
    `)

    this.schema.dropTable(this.outboundItemUnitsTable)
    this.schema.dropTable(this.outboundItemsTable)
    this.schema.dropTable(this.outboundsTable)
  }
}
