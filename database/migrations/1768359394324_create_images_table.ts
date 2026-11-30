import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Images extends BaseSchema {
  protected tableName = 'images'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('owner_type').notNullable()
      table.uuid('owner_id').notNullable()

      table.text('path').notNullable()
      table.integer('sort_order').defaultTo(0)
      table.boolean('is_primary').defaultTo(false)

      table.timestamp('created_at', { useTz: true })

      table.index(['owner_type', 'owner_id'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
