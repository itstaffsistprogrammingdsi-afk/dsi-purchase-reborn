import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'measurement_sessions'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.uuid('client_id').nullable()
      table.unique(['user_id', 'client_id'], {
        indexName: 'measurement_sessions_user_client_unique',
      })
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropUnique(['user_id', 'client_id'], 'measurement_sessions_user_client_unique')
      table.dropColumn('client_id')
    })
  }
}
