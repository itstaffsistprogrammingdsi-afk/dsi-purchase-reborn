import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected stockMovement = 'stock_movements'
  protected stock = 'stocks'
  protected warehouseZones = 'warehouse_zones'
  protected warehouseLocations = 'warehouse_locations'

  async up() {
    this.schema.createTable(this.warehouseZones, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('warehouse_id').notNullable()

      table
        .enum('type', [
          'rack',
          'floor',
          'staging',
          'inbound',
          'outbound',
          'aisle',
          'bay',
          'layer',
          'bin',
        ])
        .notNullable()

      table.string('name').notNullable()
      table.string('code').nullable()

      table.integer('x_position').notNullable().defaultTo(0)
      table.integer('y_position').notNullable().defaultTo(0)
      table.integer('width').notNullable().defaultTo(200)
      table.integer('height').notNullable().defaultTo(200)

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())

      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE')

      table.index(['warehouse_id'])
    })

    this.schema.createTable(this.warehouseLocations, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.uuid('zone_id').notNullable()

      table.string('code').notNullable()

      table.integer('x_position').notNullable().defaultTo(0)
      table.integer('y_position').notNullable().defaultTo(0)

      table.integer('width').notNullable().defaultTo(100)
      table.integer('height').notNullable().defaultTo(100)

      table.decimal('max_quantity', 14, 4)
      table.json('metadata').nullable()

      table.boolean('is_active').defaultTo(true)

      table.timestamp('created_at', { useTz: true }).defaultTo(this.now())

      table.foreign('zone_id').references('id').inTable('warehouse_zones').onDelete('CASCADE')

      table.unique(['zone_id', 'code'])

      table.index(['zone_id'])
    })

    this.schema.alterTable(this.stockMovement, (table) => {
      table.uuid('from_location_id').nullable().after('warehouse_id')
      table.uuid('to_location_id').nullable().after('from_location_id')

      table
        .foreign('from_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('SET NULL')

      table
        .foreign('to_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('SET NULL')

      table.index(['from_location_id'])
      table.index(['to_location_id'])
    })

    this.schema.dropTableIfExists(this.stock)

    this.schema.createTable(this.stock, (table) => {
      table.uuid('product_id').notNullable()
      table.uuid('warehouse_id').notNullable()
      table.uuid('warehouse_location_id').notNullable()

      table.decimal('quantity', 14, 4).notNullable().defaultTo(0)

      table.primary(['product_id', 'warehouse_location_id'])

      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE')
      table.foreign('warehouse_id').references('id').inTable('warehouses').onDelete('CASCADE')

      table
        .foreign('warehouse_location_id')
        .references('id')
        .inTable('warehouse_locations')
        .onDelete('CASCADE')
    })
  }

  async down() {
    this.schema.dropTable(this.stock)

    this.schema.alterTable(this.stockMovement, (table) => {
      table.dropForeign(['from_location_id'])
      table.dropForeign(['to_location_id'])

      table.dropColumn('from_location_id')
      table.dropColumn('to_location_id')
    })

    this.schema.dropTable(this.warehouseLocations)
    this.schema.dropTable(this.warehouseZones)
  }
}
