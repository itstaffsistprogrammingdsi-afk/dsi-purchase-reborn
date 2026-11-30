import CalculationInput from '#models/calculation_input'
import { saveCalcInputValidator } from '#validators/calculation_input'
import type { HttpContext } from '@adonisjs/core/http'

export default class CalculationInputsApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const templateId = request.input('templateId')
    const data = CalculationInput.query()
    if (search) {
      data.whereILike('name', `%${search}%`)
    }
    if (templateId) {
      data.where('templateId', templateId)
    }
    data.limit(30)
    return await data
  }

  async firstByItemOwner({ params: { owner_id, item_id } }: HttpContext) {
    return await CalculationInput.query()
      .where('ownerId', owner_id)
      .where('itemId', item_id)
      .first()
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request }: HttpContext) {
    const payload = await saveCalcInputValidator.validate(request.all())
    const existing = await CalculationInput.query()
      .where('itemId', payload.itemId)
      .where('ownerId', payload.ownerId)
      .first()

    if (existing) {
      existing.value = payload.value
      await existing.save()
    } else {
      await CalculationInput.create(payload)
    }

    return 'Ok'
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await CalculationInput.find(id)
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
