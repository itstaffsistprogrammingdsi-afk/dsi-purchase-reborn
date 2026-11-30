import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('warehouse_zones', (table) => {
      table.text('rack_image_path').nullable()
      table.string('rack_image_original_name').nullable()
      table.integer('rack_image_x_position').notNullable().defaultTo(0)
      table.integer('rack_image_y_position').notNullable().defaultTo(0)
      table.integer('rack_image_width').notNullable().defaultTo(800)
      table.integer('rack_image_height').notNullable().defaultTo(600)
      table.decimal('rack_image_opacity', 3, 2).notNullable().defaultTo(0.5)
    })
  }

  async down() {
    this.schema.alterTable('warehouse_zones', (table) => {
      table.dropColumns(
        'rack_image_path',
        'rack_image_original_name',
        'rack_image_x_position',
        'rack_image_y_position',
        'rack_image_width',
        'rack_image_height',
        'rack_image_opacity'
      )
    })
  }
}
