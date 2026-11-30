import CalculationOperand from '#models/calculation_operand'
import MasterPolicy from '#policies/master_policy'
import {
  createCalcOperandValidator,
  updateCalcOperandValidator,
} from '#validators/calculation_operand'

import type { HttpContext } from '@adonisjs/core/http'

export default class CalculationOperandsController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('view')

    const page = request.input('page', 1)
    const name = request.input('name')
    const limit = 10
    const templateId = request.input('template_id')
    const itemId = request.input('item_id')

    if (!templateId || !itemId) {
      return inertia.render('master/calculation-operands/index', {
        data: null,
        templateId,
        itemId,
      })
    }

    const query = CalculationOperand.query().preload('item')

    if (name) {
      query.whereILike('name', `%${name}%`)
    }

    query.where('itemId', itemId)

    const data = await query.orderBy('position', 'asc').paginate(page, limit)

    return inertia.render('master/calculation-operands/index', {
      data,
      templateId,
      itemId,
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
    const payload = await createCalcOperandValidator.validate(data)
    await CalculationOperand.create(payload)

    return response.redirect().withQs().toPath('/master/calculation-operands')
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
    const payload = await updateCalcOperandValidator.validate(data)

    const d = await CalculationOperand.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('edit', d)
    await d.merge(payload).save()

    return response.redirect().withQs().toPath('/master/calculation-operands')
  }

  /**
   * Delete record
   */
  async destroy({ params, response, bouncer }: HttpContext) {
    const id = params.id ?? ''
    const data = await CalculationOperand.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('delete', data)
    await data.delete()

    return response.redirect().withQs().toPath('/master/calculation-operands')
  }
}
