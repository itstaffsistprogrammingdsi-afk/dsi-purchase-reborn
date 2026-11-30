import type { HttpContext } from '@adonisjs/core/http'
import Warehouse from '#models/warehouse'
import WarehouseZone from '#models/warehouse_zone'

export default class WarehouseZonesController {
  async index({ params, inertia }: HttpContext) {
    const warehouse = await Warehouse.findOrFail(params.warehouseId)
    const zones = await WarehouseZone.query().where('warehouseId', warehouse.id).preload('locations')

    return inertia.render('warehouse/zone/index', {
      warehouse: warehouse.serialize(),
      zones: zones.map(z => z.serialize()),
    })
  }

  async show({ params, inertia }: HttpContext) {
    const zone = await WarehouseZone.findOrFail(params.zoneId)
    await zone.load('warehouse')
    await zone.load('locations')

    return inertia.render('warehouse/zone/show', {
      zone: zone.serialize(),
      warehouse: zone.warehouse.serialize(),
      locations: zone.locations.map(l => l.serialize()),
    })
  }
}