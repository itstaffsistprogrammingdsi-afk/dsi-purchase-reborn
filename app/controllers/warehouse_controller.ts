import type { HttpContext } from '@adonisjs/core/http'

export default class WarehouseController {
  async index({ inertia }: HttpContext) {
    return inertia.render('warehouse/warehouse/index', {})
  }

  async show({ inertia, params }: HttpContext) {
    return inertia.render('warehouse/warehouse/show', { warehouseId: params.id })
  }
}
