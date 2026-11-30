import ProductCategory from '#models/product_category'
import { createProductCategoryValidator } from '#validators/product_category'
import type { HttpContext } from '@adonisjs/core/http'

export default class ProductCategoryApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')

    const ids = request.input('ids')
    const data = ProductCategory.query()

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
    const payload = await createProductCategoryValidator.validate(request.all())
    const data = await ProductCategory.create(payload)
    return data
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await ProductCategory.find(id)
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
