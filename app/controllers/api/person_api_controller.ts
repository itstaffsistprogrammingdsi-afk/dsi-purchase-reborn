import Person from '#models/person'
import { createPersonValidator } from '#validators/person'
import type { HttpContext } from '@adonisjs/core/http'

export default class PersonApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const category = request.input('category')
    const data = Person.query()
    if (category) {
      data.where('category', category)
    }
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
    console.log(request.all())
    const payload = await createPersonValidator.validate(request.all())
    console.log(payload)
    const data = await Person.create(payload)
    return data
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await Person.find(id)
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
