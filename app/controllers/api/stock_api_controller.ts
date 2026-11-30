import Stock from '#models/stock'
import type { HttpContext } from '@adonisjs/core/http'

export default class StockApiController {
  async index({ request }: HttpContext) {
    const warehouseLocationId = request.input('warehouseLocationId')
    const warehouseId = request.input('warehouseId')
    const productId = request.input('productId')
    const withProduct = request.input('withProduct')
    const withLocation = request.input('withLocation')
    const limit = request.input('limit', 30)
    const data = Stock.query()

    if (warehouseLocationId) {
      data.where('warehouseLocationId', warehouseLocationId)
    }

    if (warehouseId) {
      data.where('warehouseId', warehouseId)
    }

    if (productId) {
      data.where('productId', productId)
    }

    if (withProduct) {
      data.preload('product', (q) => q.preload('mainImage'))
    }

    if (withLocation) {
      data.preload('location')
    }

    data.limit(limit)
    return await data
  }

  // async store({ request }: HttpContext) {
  //   const payload = await createStockMovementValidator.validate(request.all())
  //   const existingStockMovement = await StockMovement.findBy('referenceId', payload.referenceId)
  //   if (existingStockMovement) {
  //     throw new Error(`existing stock movement with ref id ${payload.referenceId} already exists`)
  //   }
  //   const trx = await db.transaction()
  //   try {
  //     // 1. Create movement
  //     const stockMovement = new StockMovement()
  //     stockMovement.useTransaction(trx)
  //     stockMovement.merge(payload)
  //     await stockMovement.save()
  //     const qty = Number(payload.quantity)
  //     await StockService.moveStock({
  //       toLocationId: payload.toLocationId,
  //       fromLocationId: payload.fromLocationId,
  //       qtyDelta: qty,
  //       productId: payload.productId,
  //       warehouseId: payload.warehouseId,
  //       trx,
  //     })
  //     await trx.commit()
  //     return { success: true }
  //   } catch (error) {
  //     await trx.rollback()
  //     throw error
  //   }
  // }
  /**
   * Show individual record
   */
  //  async show({ params }: HttpContext) {
  //    const id = params.id ?? null
  //    const data = await Location.find(id)
  //    return data
  //  }
  /**
   * Handle form submission for the edit action
   */
  // async update({ params: { id }, request }: HttpContext) {
  //   const data = await WarehouseLocation.findOrFail(id)
  //   const payload = await updateWarehouseLocationValidator.validate(request.all())
  //   data.merge(payload)
  //   await data.save()
  //   return 'Ok'
  // }
}
