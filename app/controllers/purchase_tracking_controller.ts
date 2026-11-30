import PurchaseDetail from '#models/purchase_detail'
import PurchaseDetailMovement from '#models/purchase_detail_movement'
import Location from '#models/location'
import {
  createPurDetMovementValidator,
  updatePurDetMovementValidator,
} from '#validators/purchase_detail_movement'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class PurchaseTrackingController {
  async index({ inertia, request }: HttpContext) {
    const page = Math.max(Number(request.input('page', 1)) || 1, 1)
    const name = String(request.input('name', '')).trim()
    const batch = String(request.input('batch', '')).trim()
    const locationId = String(request.input('locationId', '')).trim()
    const limit = 10
    const latestLocationExpression = `(
      SELECT pdm.location_id
      FROM purchase_detail_movements pdm
      WHERE pdm.purchase_detail_id = purchase_details.id
      ORDER BY pdm.date DESC NULLS LAST, pdm.created_at DESC, pdm.id DESC
      LIMIT 1
    )`

    const query = PurchaseDetail.query()
      .select('*')
      .select(
        db.raw(`
          EXISTS (
            SELECT 1 FROM stock_movements sm
            WHERE sm.reference_id = purchase_details.id
            AND sm.reference_type = 'purchase_detail'
          ) as "hasStockMovement"
        `)
      )
      .preload('movements', (movementQuery) => {
        movementQuery.preload('location').orderByRaw('date ASC NULLS FIRST, created_at ASC, id ASC')
      })
      .preload('purchase')
      .preload('product', (pQuery) => {
        pQuery.preload('mainImage')
      })

    if (name) {
      query.whereHas('product', (productQuery) => {
        productQuery.whereILike('name', `%${name}%`)
      })
    }

    if (batch) {
      query.whereHas('purchase', (q) => {
        q.whereILike('batch_number', `%${batch}%`)
      })
    }

    if (locationId) {
      query.whereRaw(`${latestLocationExpression} = ?`, [locationId])
    }

    const summaryQuery = db
      .from('purchase_details as pd')
      .leftJoin('products as summary_product', 'summary_product.id', 'pd.product_id')
      .leftJoin('purchases as summary_purchase', 'summary_purchase.id', 'pd.purchase_id')
      .select([
        db.raw('COUNT(DISTINCT pd.product_id) as total_products'),
        db.raw('COALESCE(SUM(pd.qty), 0) as total_quantity'),
        db.raw(`
          COALESCE(SUM(
            CASE
              WHEN COALESCE(
                NULLIF(pd.total_price, 0),
                NULLIF(pd.total_unit_price, 0),
                pd.qty * NULLIF(pd.price_per_unit, 0)
              ) IS NOT NULL
              THEN COALESCE(
                NULLIF(pd.total_price, 0),
                NULLIF(pd.total_unit_price, 0),
                pd.qty * NULLIF(pd.price_per_unit, 0)
              ) * CASE
                WHEN UPPER(COALESCE(pd.currency, 'IDR')) = 'IDR' THEN 1
                ELSE COALESCE(pd.exchange_rate, summary_purchase.exchange_rate, 1)
              END
              ELSE pd.qty * COALESCE(summary_product.base_price, 0)
            END
          ), 0) as total_nominal
        `),
        db.raw(`COUNT(DISTINCT (
          SELECT summary_movement.location_id
          FROM purchase_detail_movements summary_movement
          WHERE summary_movement.purchase_detail_id = pd.id
          ORDER BY summary_movement.date DESC NULLS LAST,
            summary_movement.created_at DESC,
            summary_movement.id DESC
          LIMIT 1
        )) as total_locations`),
      ])

    if (name) {
      summaryQuery.whereILike('summary_product.name', `%${name}%`)
    }

    if (batch) {
      summaryQuery.whereILike('summary_purchase.batch_number', `%${batch}%`)
    }

    if (locationId) {
      summaryQuery.whereRaw(
        `(
          SELECT summary_movement.location_id
          FROM purchase_detail_movements summary_movement
          WHERE summary_movement.purchase_detail_id = pd.id
          ORDER BY summary_movement.date DESC NULLS LAST,
            summary_movement.created_at DESC,
            summary_movement.id DESC
          LIMIT 1
        ) = ?`,
        [locationId]
      )
    }

    const [purchaseDetails, summaryRow, locations] = await Promise.all([
      query.orderBy('createdAt', 'desc').paginate(page, limit),
      summaryQuery.first(),
      Location.query().orderBy('sortOrder', 'asc').orderBy('name', 'asc'),
    ])

    const data = purchaseDetails.all().map((item) => {
      const purchaseNominal =
        Number(item.totalPrice ?? 0) ||
        Number(item.totalUnitPrice ?? 0) ||
        Number(item.qty ?? 0) * Number(item.pricePerUnit ?? 0)
      const exchangeRate =
        (item.currency ?? 'IDR').toUpperCase() === 'IDR'
          ? 1
          : Number(item.exchangeRate ?? item.purchase?.exchangeRate ?? 1)
      const nominalIdr = purchaseNominal
        ? purchaseNominal * exchangeRate
        : Number(item.qty ?? 0) * Number(item.product?.basePrice ?? 0)

      return {
        ...item.serialize(),
        hasStockMovement: Boolean(item.$extras?.hasStockMovement),
        nominalIdr,
      }
    })

    return inertia.render('purchase-tracking/purchase-tracking', {
      purchaseDetails: { data, meta: purchaseDetails.getMeta() },
      locations: locations.map((location) => location.serialize()),
      summary: {
        totalProducts: Number(summaryRow?.total_products ?? 0),
        totalQuantity: Number(summaryRow?.total_quantity ?? 0),
        totalNominal: Number(summaryRow?.total_nominal ?? 0),
        totalLocations: Number(summaryRow?.total_locations ?? 0),
      },
      filter: {
        name: name || undefined,
        batch: batch || undefined,
        locationId: locationId || undefined,
      },
    })
  }

  async createMovement({ response, request }: HttpContext) {
    const payload = await createPurDetMovementValidator.validate(request.all())
    await PurchaseDetailMovement.create(payload)
    return response.redirect().back()
  }

  async updateMovement({ response, request }: HttpContext) {
    const payload = await updatePurDetMovementValidator.validate(request.all())
    const data = await PurchaseDetailMovement.findOrFail(payload.id)
    data.date = payload.date
    data.locationId = payload.locationId
    await data.save()
    return response.redirect().back()
  }

  async deleteMovement({ response, params: { movementId } }: HttpContext) {
    const id = movementId ?? ''
    const data = await PurchaseDetailMovement.findOrFail(id)
    await data.delete()
    return response.redirect().back()
  }
}
