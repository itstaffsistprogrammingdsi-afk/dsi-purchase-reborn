import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    await this.db.rawQuery(`
      WITH receipt_supply AS (
        SELECT
          receipt.id AS source_receipt_id,
          receipt.purchase_detail_component_id,
          receipt.good_qty,
          COALESCE(
            SUM(receipt.good_qty) OVER (
              PARTITION BY receipt.purchase_detail_component_id
              ORDER BY inbound.created_at, receipt.created_at, receipt.id
              ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
            ),
            0
          ) AS supplied_before
        FROM inbound_component_receipts AS receipt
        JOIN inbound_items AS item ON item.id = receipt.inbound_item_id
        JOIN inbounds AS inbound ON inbound.id = item.inbound_id
      ),
      component_demand AS (
        SELECT
          component.id AS purchase_detail_component_id,
          component.quantity_per_unit * COALESCE(SUM(item.received_qty), 0) AS demanded_qty
        FROM purchase_detail_components AS component
        LEFT JOIN inbound_items AS item
          ON item.purchase_detail_id = component.purchase_detail_id
          AND item.receipt_mode = 'components'
        GROUP BY component.id, component.quantity_per_unit
      ),
      allocations AS (
        SELECT
          supply.source_receipt_id,
          supply.purchase_detail_component_id,
          LEAST(
            supply.good_qty,
            GREATEST(demand.demanded_qty - supply.supplied_before, 0)
          ) AS allocated_qty
        FROM receipt_supply AS supply
        JOIN component_demand AS demand
          ON demand.purchase_detail_component_id = supply.purchase_detail_component_id
      )
      INSERT INTO component_consumptions (
        source_receipt_id,
        purchase_detail_component_id,
        quantity
      )
      SELECT source_receipt_id, purchase_detail_component_id, allocated_qty
      FROM allocations
      WHERE allocated_qty > 0
    `)
  }

  async down() {
    await this.db.from('component_consumptions').whereNull('completion_inbound_item_id').delete()
  }
}
