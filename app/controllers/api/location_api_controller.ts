import Location from '#models/location'
import type { HttpContext } from '@adonisjs/core/http'

export default class LocationApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const data = Location.query()
    if (search) {
      data.whereILike('name', `%${search}%`)
    }
    data.limit(30)
    return await data
  }

  /**
   * Handle form submission for the create action
   */
  // async store({ request }: HttpContext) {
  //   const payload = await createSupplierValidator.validate(request.all())
  //   const data = await Location.create(payload)
  //   return data
  // }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await Location.find(id)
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
