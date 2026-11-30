import Unit from '#models/unit'
import MasterPolicy from '#policies/master_policy'
import { createUnitValidator, updateUnitValidator } from '#validators/unit'
import type { HttpContext } from '@adonisjs/core/http'

export default class UnitMasterController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('view')

    const page = request.input('page', 1)
    const name = request.input('name')
    const limit = 10

    const query = Unit.query()

    if (name) {
      query.whereILike('name', `%${name}%`)
    }

    const data = await query.orderBy('created_at', 'desc').paginate(page, limit)

    return inertia.render('master/unit/index', {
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
    const payload = await createUnitValidator.validate(data)
    await Unit.create(payload)

    return response.redirect().toPath('/master/product-units')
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
    const payload = await updateUnitValidator.validate(data)

    const d = await Unit.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('edit', d)
    await d.merge(payload).save()

    return response.redirect().toPath('/master/product-units')
  }

  /**
   * Delete record
   */
  async destroy({ params, response, bouncer }: HttpContext) {
    const id = params.id ?? ''
    const data = await Unit.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('delete', data)
    await data.delete()

    return response.redirect().toPath('/master/product-units')
  }
}
