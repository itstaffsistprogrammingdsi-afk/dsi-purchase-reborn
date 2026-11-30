import type { HttpContext } from '@adonisjs/core/http'

export default class StockController {
  async index({ inertia }: HttpContext) {
    return inertia.render('stock/index', {})
  }
}
