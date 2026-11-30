import StockUnit from '#models/stock_unit'
import StoragePolicy from '#policies/storage_policy'
import type { HttpContext } from '@adonisjs/core/http'

export default class StockUnitApiController {
  async index({ request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    const warehouseLocationId = request.input('warehouseLocationId')
    const warehouseId = request.input('warehouseId')
    const productId = request.input('productId')
    const status = request.input('status')
    const withProduct = request.input('withProduct')
    const limit = Number(request.input('limit', 30))

    const query = StockUnit.query().orderBy('updatedAt', 'desc').limit(limit)

    if (warehouseLocationId) {
      query.where('warehouseLocationId', warehouseLocationId)
    }

    if (warehouseId) {
      query.where('warehouseId', warehouseId)
    }

    if (productId) {
      query.where('productId', productId)
    }

    if (status) {
      query.where('status', status)
    }

    if (withProduct) {
      query.preload('product', (productQuery) => {
        productQuery.preload('mainImage')
      })
    }

    query.preload('location').preload('purchaseDetail').preload('storer')

    return await query
  }

  async scan({ request, bouncer }: HttpContext) {
    await bouncer.with(StoragePolicy).authorize('view')

    const qrValue = String(request.input('value', '')).trim()

    if (!qrValue) {
      throw new Error('QR value wajib diisi')
    }

    return await StockUnit.query()
      .where('qrValue', qrValue)
      .preload('product')
      .preload('warehouse')
      .preload('location', (locationQuery) => {
        locationQuery.preload('zone')
      })
      .preload('purchaseDetail')
      .preload('inboundItem')
      .preload('storer')
      .firstOrFail()
  }
}
