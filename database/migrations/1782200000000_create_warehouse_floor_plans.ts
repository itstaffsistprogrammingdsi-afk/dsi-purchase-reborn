import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'warehouse_floor_plans'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))
      table
        .uuid('warehouse_id')
        .notNullable()
        .references('id')
        .inTable('warehouses')
        .onDelete('CASCADE')
      table.integer('floor_number').notNullable()
      table.text('image_path').notNullable()
      table.string('original_name').notNullable()
      table.integer('x_position').notNullable().defaultTo(0)
      table.integer('y_position').notNullable().defaultTo(0)
      table.integer('width').notNullable().defaultTo(800)
      table.integer('height').notNullable().defaultTo(600)
      table.decimal('opacity', 3, 2).notNullable().defaultTo(0.5)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['warehouse_id', 'floor_number'])
      table.index(['warehouse_id', 'floor_number'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
