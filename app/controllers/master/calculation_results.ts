import CalculationResult from '#models/calculation_result'
import Product from '#models/product'
import { CalculationOwner } from '#types/enum.type'
import { CalculationResultWithRelations } from '#types/response.type'
import { CalculationResult as CalcResultRes } from '#types/model.type'
import {
  createCalcResultsValidator,
  updateCalcResultsValidator,
} from '#validators/calculation_results'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import CalculationItemResult from '#models/calculation_item_result'
import CalculationInput from '#models/calculation_input'
import CogsPolicy from '#policies/cogs_policy'

export default class CalculationResultsController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(CogsPolicy).authorize('view')

    const page = request.input('page', 1)
    const name = request.input('name')
    const limit = 10

    const query = CalculationResult.query()

    if (name) {
      query.whereILike('name', `%${name}%`)
    }

    const data = await query.orderBy('created_at', 'desc').preload('template').paginate(page, limit)

    const res: CalculationResultWithRelations[] = []

    for (const d of data.all()) {
      if (d.ownerType === CalculationOwner.products) {
        const product = await Product.findOrFail(d.ownerId)
        const result: CalcResultRes = d.serialize() as CalcResultRes

        const final = await db
          .from('calculation_item_results')
          .select(['calculation_item_results.value', 'calculation_item_results.updated_at'])
          .join('calculation_items as ci', 'ci.id', '=', 'calculation_item_results.item_id')
          .where('ci.is_result', true)
          .where('calculation_item_results.owner_id', result.ownerId)
          .where('ci.template_id', d.templateId)
          .first()

        if (final) {
          d.value = final.value ?? null
          d.calculatedAt = final.updated_at ? DateTime.fromJSDate(final.updated_at) : null
          await d.save()
        }

        res.push({
          ...result,
          ownerName: product.name,
          templateName: d.template.name,
        })
      }
    }

    return inertia.render('master/calculation-results/index', {
      data: { data: res, meta: data.getMeta() },
    })
  }

  /**
   * Display form to create a new record
   */
  async create({ bouncer }: HttpContext) {
    await bouncer.with(CogsPolicy).authorize('create')
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request, response, bouncer }: HttpContext) {
    await bouncer.with(CogsPolicy).authorize('create')

    const data = request.all()
    const payload = await createCalcResultsValidator.validate(data)
    await CalculationResult.create(payload)

    return response.redirect().toPath('/calculation-results')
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
    const payload = await updateCalcResultsValidator.validate(data)

    const d = await CalculationResult.findOrFail(id)
    await bouncer.with(CogsPolicy).authorize('edit', d)
    await d.merge(payload).save()

    return response.redirect().toPath('/calculation-results')
  }

  /**
   * Delete record
   */
  async destroy({ params, response, bouncer }: HttpContext) {
    const id = params.id ?? ''

    const trx = await db.transaction()

    try {
      const calcRes = await CalculationResult.findOrFail(id, { client: trx })
      await bouncer.with(CogsPolicy).authorize('delete', calcRes)
      await CalculationItemResult.query({ client: trx })
        .leftJoin('calculation_items as ci', 'ci.id', '=', 'calculation_item_results.item_id')
        .where('calculation_item_results.owner_type', calcRes.ownerType)
        .where('calculation_item_results.owner_id', calcRes.ownerId)
        .where('ci.template_id', calcRes.templateId)
        .delete()
      await CalculationInput.query({ client: trx })
        .leftJoin('calculation_items as ci', 'ci.id', '=', 'calculation_inputs.item_id')
        .where('calculation_inputs.owner_type', calcRes.ownerType)
        .where('calculation_inputs.owner_id', calcRes.ownerId)
        .where('ci.template_id', calcRes.templateId)
        .delete()
      calcRes.useTransaction(trx)
      await calcRes.delete()
      await trx.commit()

      return response.redirect().toPath('/calculation-results')
    } catch (error) {
      await trx.rollback()
      // return response.redirect().toRoute('calculation_results.index')
      throw error
    }
  }
}
