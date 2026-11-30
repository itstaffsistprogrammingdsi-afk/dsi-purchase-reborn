import Location from '#models/location'
import MasterPolicy from '#policies/master_policy'
import { createLocationValidator, updateLocationValidator } from '#validators/location'
import type { HttpContext } from '@adonisjs/core/http'

export default class LocationMasterController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('view')

    const page = request.input('page', 1)
    const limit = 10

    const data = await Location.query().orderBy('createdAt', 'desc').paginate(page, limit)

    return inertia.render('master/location/index', {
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
    const payload = await createLocationValidator.validate(data)
    await Location.create(payload)

    return response.redirect().back()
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
    const payload = await updateLocationValidator.validate(data)

    const location = await Location.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('edit', location)
    await location.merge(payload).save()

    return response.redirect().back()
  }

  /**
   * Delete record
   */
  // async destroy({ params }: HttpContext) {}
}
