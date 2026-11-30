import type { HttpContext } from '@adonisjs/core/http'

export default class ProductCogsController {
  async index({ inertia }: HttpContext) {
    return inertia.render('home', {})
  }
}
