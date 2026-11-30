import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Purchases extends BaseSchema {
  protected tableName = 'purchases'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('purchase_number').notNullable().unique()
      table.enu('purchase_type', ['import', 'local']).notNullable()

      table.string('country', 3) // ISO 3166-1 alpha-3
      table.string('batch_number')

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
