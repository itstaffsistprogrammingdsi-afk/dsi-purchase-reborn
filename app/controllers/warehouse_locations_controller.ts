import type { HttpContext } from '@adonisjs/core/http'
import WarehouseLocation from '#models/warehouse_location'

export default class WarehouseLocationsController {
  async index({ params, inertia }: HttpContext) {
    const locations = await WarehouseLocation.query()
      .where('zoneId', params.zoneId)
      .preload('zone', (q) => q.preload('warehouse'))

    if (locations.length === 0) {
      throw new Error('No locations found')
    }

    return inertia.render('warehouse/location/index', {
      locations: locations.map(l => l.serialize()),
      zone: locations[0].zone.serialize(),
      warehouse: locations[0].zone.warehouse.serialize(),
    })
  }

  async show({ params, inertia }: HttpContext) {
    const location = await WarehouseLocation.findOrFail(params.locationId)
    await location.load('zone', (q) => q.preload('warehouse'))

    return inertia.render('warehouse/location/show', {
      location: location.serialize(),
      zone: location.zone.serialize(),
      warehouse: location.zone.warehouse.serialize(),
    })
  }
}