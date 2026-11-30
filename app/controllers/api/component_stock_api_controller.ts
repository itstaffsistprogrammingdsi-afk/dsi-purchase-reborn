import ComponentStockLot from '#models/component_stock_lot'
import ComponentStockMovement from '#models/component_stock_movement'
import InboundPolicy from '#policies/inbound_policy'
import StoragePolicy from '#policies/storage_policy'
import ComponentInventoryService from '#services/component_inventory_service'
import { storeInboundComponentsValidator } from '#validators/component_inventory'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class ComponentStockApiController {
  async index({ request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    const warehouseId = request.input('warehouseId')
    const warehouseLocationId = request.input('warehouseLocationId')
    const search = String(request.input('search', '')).trim()

    const query = ComponentStockLot.query()
      .preload('purchaseDetailComponent')
      .preload('warehouse')
      .preload('location', (locationQuery) => locationQuery.preload('zone'))
      .preload('inboundComponentReceipt', (receiptQuery) => {
        receiptQuery.preload('inboundItem', (itemQuery) => itemQuery.preload('inbound'))
      })
      .orderBy('updatedAt', 'desc')

    if (warehouseId) query.where('warehouseId', warehouseId)
    if (warehouseLocationId) query.where('warehouseLocationId', warehouseLocationId)
    if (search) {
      query.whereHas('purchaseDetailComponent', (componentQuery) => {
        componentQuery
          .whereILike('componentCode', `%${search}%`)
          .orWhereILike('componentName', `%${search}%`)
      })
    }

    return query
  }

  async movements({ request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    const warehouseId = request.input('warehouseId')
    const warehouseLocationId = request.input('warehouseLocationId')
    const limit = Math.min(200, Math.max(1, Number(request.input('limit', 100))))
    const query = ComponentStockMovement.query()
      .preload('purchaseDetailComponent')
      .preload('warehouse')
      .preload('location')
      .preload('referenceInboundItem', (itemQuery) => itemQuery.preload('inbound'))
      .preload('creator')
      .orderBy('createdAt', 'desc')
      .limit(limit)

    if (warehouseId) query.where('warehouseId', warehouseId)
    if (warehouseLocationId) query.where('warehouseLocationId', warehouseLocationId)
    return query
  }

  async inboundItemPlan({ params, bouncer }: HttpContext) {
    await bouncer.with(InboundPolicy).authorize('view')
    return ComponentInventoryService.getInboundItemStoragePlan(params.itemId)
  }

  async storeInboundItem({ params, request, auth, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('submit')
    const payload = await storeInboundComponentsValidator.validate(request.all())

    const storedBy = (auth.user as { id: string } | undefined)?.id

    return db.transaction((trx) =>
      ComponentInventoryService.storeInboundItem(
        trx,
        params.itemId,
        payload.warehouseLocationId,
        storedBy
      )
    )
  }
}
