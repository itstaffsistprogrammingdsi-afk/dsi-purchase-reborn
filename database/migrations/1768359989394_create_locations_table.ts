import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Locations extends BaseSchema {
  protected tableName = 'locations'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.enu('type', ['import_movement', 'local_movement', 'warehouse']).notNullable()

      table.string('name').notNullable()
      table.text('address')
      table.integer('sort_order')

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
