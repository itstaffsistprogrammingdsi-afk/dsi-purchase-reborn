import WarehouseLocation from '#models/warehouse_location'
import PdfService from '#services/pdf_service'
import {
  WarehouseLocationCapacityService,
  type LocationDimensions,
} from '#services/warehouse_location_capacity_service'
import {
  createWarehouseLocationValidator,
  updateWarehouseLocationValidator,
} from '#validators/warehouse_location'
import type { HttpContext } from '@adonisjs/core/http'
import QRCode from 'qrcode'

export default class WarehouseLocationApiController {
  async index({ request }: HttpContext) {
    const zoneId = request.input('zoneId')
    const withTotalItems = request.input('withTotalItems')
    const limit = request.input('limit', 30)

    const query = WarehouseLocation.query()

    if (zoneId) {
      query.where('zoneId', zoneId)
    }

    query.limit(limit)

    const data = await query
    const finalData = data.map(
      (location) => location.serialize() as unknown as LocationDimensions & Record<string, unknown>
    )

    return withTotalItems ? WarehouseLocationCapacityService.enrich(finalData) : finalData
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request }: HttpContext) {
    const payload = await createWarehouseLocationValidator.validate(request.all())
    await WarehouseLocation.create(payload)
    return 'Ok'
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await WarehouseLocation.query().where('id', id).preload('zone').firstOrFail()
    const serialized = data.serialize() as unknown as LocationDimensions & Record<string, unknown>
    const [location] = await WarehouseLocationCapacityService.enrich([serialized])
    return location
  }

  async scan({ params }: HttpContext) {
    const value = params.value ?? ''

    const location = await WarehouseLocation.query()
      .where('id', value)
      .orWhere('code', value)
      .preload('zone')
      .firstOrFail()
    const serialized = location.serialize() as unknown as LocationDimensions &
      Record<string, unknown>
    const [result] = await WarehouseLocationCapacityService.enrich([serialized])
    return result
  }

  async downloadQr({ params, response }: HttpContext) {
    const location = await WarehouseLocation.query()
      .where('id', params.id)
      .preload('zone', (query) => query.preload('warehouse'))
      .firstOrFail()

    const buffer = await PdfService.render(
      'pdf/warehouse_location_qr',
      {
        title: 'Warehouse Location QR',
        warehouseName: location.zone.warehouse.name,
        zoneName: location.zone.name,
        zoneCode: location.zone.code ?? '-',
        floorNumber: location.zone.floorNumber,
        locationCode: location.code,
        locationId: location.id,
        qrDataUrl: await QRCode.toDataURL(location.id, {
          margin: 1,
          width: 220,
        }),
      },
      {
        displayHeaderFooter: false,
        preferCSSPageSize: true,
        margin: {
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
        },
      }
    )

    response.header('Content-Type', 'application/pdf')
    response.header(
      'Content-Disposition',
      `attachment; filename=warehouse_location_${location.code.replace(/[\\/]/g, '-')}.pdf`
    )

    return response.send(buffer)
  }

  /**
   * Handle form submission for the edit action
   */
  async update({ params: { id }, request }: HttpContext) {
    const data = await WarehouseLocation.findOrFail(id)
    const payload = await updateWarehouseLocationValidator.validate(request.all())
    data.merge(payload)
    await data.save()
    return 'Ok'
  }

  async destroy({ params: { id } }: HttpContext) {
    const data = await WarehouseLocation.findOrFail(id)
    await data.delete()
    return { success: true }
  }
}
