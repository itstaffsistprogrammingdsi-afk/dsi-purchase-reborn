import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.defer(async (db) => {
      await db.rawQuery(`
        INSERT INTO purchase_details (
          id, purchase_id, supplier_purchase_id, product_id, qty, supplier_id,
          currency, invoice_number, price_per_unit, total_unit_price,
          mould_price, mould_qty, total_mould_price, discount, shipping_cost,
          total_price, cbm_per_unit, total_cbm, purchase_detail_number,
          created_at, updated_at
        )
        SELECT
          pid.id,
          sp.purchase_batch_id,
          pid.purchase_invoice_id,
          pid.product_id,
          pid.qty,
          sp.supplier_id,
          sp.currency,
          sp.supplier_invoice_number,
          pid.price_per_unit,
          pid.total_unit_price,
          pid.mould_price,
          pid.mould_qty,
          pid.total_mould_price,
          pid.discount,
          pid.shipping_cost,
          pid.total_price,
          pid.cbm_per_unit,
          pid.total_cbm,
          ROW_NUMBER() OVER (PARTITION BY pid.purchase_invoice_id ORDER BY pid.created_at, pid.id),
          pid.created_at,
          pid.updated_at
        FROM purchase_invoice_details pid
        JOIN supplier_purchases sp ON sp.id = pid.purchase_invoice_id
        WHERE pid.purchase_detail_id IS NULL
          AND NOT EXISTS (SELECT 1 FROM purchase_details pd WHERE pd.id = pid.id)
      `)

      await db.rawQuery(`
        UPDATE purchase_invoice_details
        SET purchase_detail_id = id
        WHERE purchase_detail_id IS NULL
          AND EXISTS (SELECT 1 FROM purchase_details pd WHERE pd.id = purchase_invoice_details.id)
      `)

      await db.rawQuery(`
        UPDATE purchase_details pd
        SET
          supplier_purchase_id = pid.purchase_invoice_id,
          qty = pid.qty,
          price_per_unit = pid.price_per_unit,
          total_unit_price = pid.total_unit_price,
          mould_price = pid.mould_price,
          mould_qty = pid.mould_qty,
          total_mould_price = pid.total_mould_price,
          discount = pid.discount,
          shipping_cost = pid.shipping_cost,
          total_price = pid.total_price,
          cbm_per_unit = pid.cbm_per_unit,
          total_cbm = pid.total_cbm,
          updated_at = COALESCE(pid.updated_at, pd.updated_at)
        FROM purchase_invoice_details pid
        WHERE pid.purchase_detail_id = pd.id
          AND EXISTS (SELECT 1 FROM supplier_purchases sp WHERE sp.id = pid.purchase_invoice_id)
      `)

      await db.rawQuery(`
        UPDATE supplier_purchases sp
        SET total_amount = COALESCE((
          SELECT SUM(COALESCE(pd.total_price, 0))
          FROM purchase_details pd
          WHERE pd.supplier_purchase_id = sp.id
        ), 0)
      `)

      await db.rawQuery(`
        UPDATE supplier_purchases sp
        SET total_paid = COALESCE((
          SELECT SUM(COALESCE(pp.base_amount, pp.amount, 0))
          FROM purchase_payments pp
          WHERE pp.supplier_purchase_id = sp.id
        ), 0)
      `)
    })
  }

  async down() {
    // Reconciliation is intentionally data-preserving and has no destructive rollback.
  }
}
