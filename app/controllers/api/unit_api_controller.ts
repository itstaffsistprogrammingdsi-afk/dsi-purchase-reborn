import Unit from '#models/unit'
import { createUnitValidator } from '#validators/unit'
import type { HttpContext } from '@adonisjs/core/http'

export default class UnitApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const ids = request.input('ids')
    const data = Unit.query()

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
    const payload = await createUnitValidator.validate(request.all())
    const data = await Unit.create(payload)
    return data
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await Unit.find(id)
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
