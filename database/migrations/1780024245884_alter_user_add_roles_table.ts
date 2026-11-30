import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected usersTable = 'users'

  async up() {
    this.schema.alterTable(this.usersTable, (table) => {
      table
        .enum('role', [
          'superadmin',
          'cogs_staff',
          'main_warehouse_staff',
          'main_warehouse_supervisor',
          'branch_warehouse_staff',
          'procurement',
        ])
        .defaultTo('branch_warehouse_staff')
    })
  }

  async down() {
    this.schema.alterTable(this.usersTable, (table) => {
      table.dropColumn('role')
    })
  }
}
