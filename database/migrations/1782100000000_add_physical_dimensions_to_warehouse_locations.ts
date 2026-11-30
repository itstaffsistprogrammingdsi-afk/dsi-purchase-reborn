import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('warehouse_locations', (table) => {
      table.decimal('length_cm', 12, 2).nullable()
      table.decimal('width_cm', 12, 2).nullable()
      table.decimal('height_cm', 12, 2).nullable()
    })
  }

  async down() {
    this.schema.alterTable('warehouse_locations', (table) => {
      table.dropColumns('length_cm', 'width_cm', 'height_cm')
    })
  }
}
