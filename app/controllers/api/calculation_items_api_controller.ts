import CalculationItem from '#models/calculation_item'
import type { HttpContext } from '@adonisjs/core/http'

export default class CalculationItemsApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const templateId = request.input('templateId')
    const data = CalculationItem.query()
    if (search) {
      data.whereILike('name', `%${search}%`)
    }
    if (templateId) {
      data.where('templateId', templateId)
    }
    data.limit(30)
    return await data
  }

  /**
   * Handle form submission for the create action
   */
  // async store({ request }: HttpContext) {
  //   const payload = await createCalcTemplateValidator.validate(request.all())
  //   const data = await CalculationTemplate.create(payload)
  //   return data
  // }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await CalculationItem.find(id)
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
