import CalculationItem from '#models/calculation_item'
import MasterPolicy from '#policies/master_policy'
import { createCalcItemValidator, updateCalcItemValidator } from '#validators/calculation_items'

import type { HttpContext } from '@adonisjs/core/http'

export default class CalculationItemsController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('view')

    const page = request.input('page', 1)
    const name = request.input('name')
    const limit = 10
    const templateId = request.input('template_id')

    if (!templateId) {
      return inertia.render('master/calculation-items/index', {
        data: null,
        templateId: null,
      })
    }

    const query = CalculationItem.query().preload('parent').preload('templateRef')

    if (name) {
      query.whereILike('name', `%${name}%`)
    }

    query.where('templateId', templateId)

    const data = await query.orderBy('orderIndex', 'asc').paginate(page, limit)

    return inertia.render('master/calculation-items/index', {
      data,
      templateId,
    })
  }

  /**
   * Display form to create a new record
   */
  // async create({}: HttpContext) {}

  /**
   * Handle form submission for the create action
   */
  async store({ request, response, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('create')

    const data = request.all()
    const payload = await createCalcItemValidator.validate(data)
    await CalculationItem.create(payload)

    return response
      .redirect()
      .withQs({ template_id: payload.templateId })
      .toPath('/master/calculation-items')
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
    const payload = await updateCalcItemValidator.validate(data)

    const d = await CalculationItem.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('edit', d)
    await d.merge(payload).save()

    return response
      .redirect()
      .withQs({ template_id: payload.templateId })
      .toPath('/master/calculation-items')
  }

  /**
   * Delete record
   */
  async destroy({ params, response, bouncer }: HttpContext) {
    const id = params.id ?? ''
    const data = await CalculationItem.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('delete', data)
    await data.delete()

    return response.redirect().toPath('/master/calculation-items')
  }
}
