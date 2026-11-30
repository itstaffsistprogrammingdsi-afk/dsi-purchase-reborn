import { BaseSchema } from '@adonisjs/lucid/schema'

export default class Persons extends BaseSchema {
  protected tableName = 'persons'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('uuid_generate_v4()'))

      table.string('name').notNullable()
      table.text('description')

      table.enu('category', ['forwarder', 'goods_pic']).notNullable()

      table.timestamp('created_at', { useTz: true })
      table.timestamp('updated_at', { useTz: true })
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
