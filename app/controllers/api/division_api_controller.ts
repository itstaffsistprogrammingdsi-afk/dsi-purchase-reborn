import Division from '#models/division'
import { createDivisionValidator } from '#validators/division'
import type { HttpContext } from '@adonisjs/core/http'

export default class DivisionApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const data = Division.query()
    if (search) {
      data.whereILike('name', `%${search}%`)
    }
    data.limit(30)
    return await data
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request }: HttpContext) {
    const payload = await createDivisionValidator.validate(request.all())
    const data = await Division.create(payload)
    return data
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await Division.find(id)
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
