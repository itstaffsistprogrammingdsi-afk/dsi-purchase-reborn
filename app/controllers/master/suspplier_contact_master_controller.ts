import Supplier from '#models/supplier'
import SupplierContact from '#models/supplier_contact'
import MasterPolicy from '#policies/master_policy'
import {
  createSupplierContactValidator,
  updateSupplierContactValidator,
} from '#validators/supplier_contact'
import type { HttpContext } from '@adonisjs/core/http'

export default class SupplierContactMasterController {
  /**
   * Display a list of resource
   */
  async index({ inertia, request, bouncer }: HttpContext) {
    await bouncer.with(MasterPolicy).authorize('view')

    const page = request.input('page', 1)
    const name = request.input('name')
    const supplierId = request.input('supplierId', null)
    const limit = 10

    const query = SupplierContact.query()

    if (name) {
      query.whereILike('name', `%${name}%`)
    }

    let data

    if (supplierId) {
      data = await query
        .orderBy('created_at', 'desc')
        .where('supplierId', supplierId)
        .paginate(page, limit)
    }

    const supplier = await Supplier.find(supplierId ?? null)

    return inertia.render('master/supplier-contact/index', {
      data,
      supplier,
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
    const payload = await createSupplierContactValidator.validate(data)
    await SupplierContact.create(payload)

    return response
      .redirect()
      .withQs({ supplierId: payload.supplierId })
      .toPath('/master/supplier-contacts')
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
    const payload = await updateSupplierContactValidator.validate(data)

    const d = await SupplierContact.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('edit', d)
    await d.merge(payload).save()

    return response
      .redirect()
      .withQs({ supplierId: data.supplierId })
      .toPath('/master/supplier-contacts')
  }

  /**
   * Delete record
   */
  async destroy({ params, response, bouncer }: HttpContext) {
    const id = params.id ?? ''
    const data = await SupplierContact.findOrFail(id)
    await bouncer.with(MasterPolicy).authorize('delete', data)
    await data.delete()

    return response
      .redirect()
      .withQs({ supplierId: data.supplierId })
      .toPath('/master/supplier-contacts')
  }
}
