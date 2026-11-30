import Supplier from '#models/supplier'
import { createSupplierValidator } from '#validators/supplier'
import type { HttpContext } from '@adonisjs/core/http'

export default class SuppliersApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const ids = request.input('ids')
    const data = Supplier.query()

    if (ids && Array.isArray(ids)) {
      data.whereIn('id', ids)
    } else {
      data.limit(30)
    }

    if (search) {
      data.whereILike('name', `%${search}%`)
    }

    return await data
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request }: HttpContext) {
    const payload = await createSupplierValidator.validate(request.all())
    const data = await Supplier.create(payload)
    return data
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await Supplier.find(id)
    return data
  }

  /**
   * Handle form submission for the edit action
   */
  // async update({ params, request }: HttpContext) {}

  /**
   * Delete record
   */
  // async destroy({ params }: HttpContext) {}
}
