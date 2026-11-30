import ProductCategory from '#models/product_category'
import MasterPolicy from '#policies/master_policy'
import {
  createProductCategoryValidator,
  updateProductCategoryValidator,
} from '#validators/product_category'
import type { HttpContext } from '@adonisjs/core/http'

export default class ProductCategoryMasterController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('view')

    const page = request.input('page', 1)
    const name = request.input('name')
    const limit = 10

    const query = ProductCategory.query()

    if (name) {
      query.whereILike('name', `%${name}%`)
    }

    const data = await query.orderBy('created_at', 'desc').paginate(page, limit)

    return inertia.render('master/product-category/index', {
      data,
    })
  }

  /**
   * Display form to create a new record
   */
  async create({ bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('create')
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request, response, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('create')

    const data = request.all()
    const payload = await createProductCategoryValidator.validate(data)
    await ProductCategory.create(payload)

    return response.redirect().toPath('/master/product-categories')
  }
  /**
   * Show individual record
   */
  // async show({ params }: HttpContext) {}

  /**
   * Edit individual record
   */
  // async edit({ params }: HttpContext) {}

  /**
   * Handle form submission for the edit action
   */
  async update({ params, request, response, bouncer }: HttpContext) {
    const id = params.id ?? ''
    const data = request.all()
    const payload = await updateProductCategoryValidator.validate(data)

    const d = await ProductCategory.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('edit', d)
    await d.merge(payload).save()

    return response.redirect().toPath('/master/product-categories')
  }

  /**
   * Delete record
   */
  async destroy({ params, response, bouncer }: HttpContext) {
    const id = params.id ?? ''
    const data = await ProductCategory.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('delete', data)
    await data.delete()

    return response.redirect().toPath('/master/product-categories')
  }
}
