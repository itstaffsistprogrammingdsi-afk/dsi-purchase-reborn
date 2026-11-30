import Warehouse from '#models/warehouse'
import WarehouseZone from '#models/warehouse_zone'
import WarehouseFloorPlan from '#models/warehouse_floor_plan'
import { WarehouseFloorPlanService } from '#services/warehouse_floor_plan_service'
import { StockUnitStatus } from '#types/enum.type'
import { createWarehouseValidator } from '#validators/warehouse'
import { createWarehouseZoneValidator } from '#validators/warehouse_zone'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { updateWarehouseFloorPlanLayoutValidator } from '#validators/warehouse_floor_plan'

const floorPlanImageOptions = { size: '10mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }

function clampNumber(value: unknown, fallback: number, min: number, max: number) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(Math.max(parsed, min), max)
}

function parseFloorNumber(value: unknown) {
  const floorNumber = Number(value)
  return Number.isInteger(floorNumber) && floorNumber >= 1 && floorNumber <= 3 ? floorNumber : null
}

export default class WarehouseApiController {
  /**
   * Display a list of resource
   */
  async index({ request }: HttpContext) {
    const search = request.input('search')
    const type = request.input('type')
    const data = Warehouse.query()

    if (search) {
      data.whereILike('name', `${search}%`)
    }
    if (type) {
      data.where('type', type)
    }

    data.limit(30)
    return await data
  }

  /**
   * Handle form submission for the create action
   */
  async store({ request }: HttpContext) {
    const payload = await createWarehouseValidator.validate(request.all())
    const data = await Warehouse.create(payload)
    return data
  }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await Warehouse.find(id)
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

  async warehouseWithZones({ params: { id }, request }: HttpContext) {
    const warehouse = await Warehouse.findOrFail(id)
    const floorNumber = request.input('floorNumber')
    const zoneQuery = WarehouseZone.query().where('warehouseId', warehouse.id)

    if (floorNumber) {
      zoneQuery.where('floorNumber', floorNumber)
    }

    const floorPlanQuery = floorNumber
      ? WarehouseFloorPlan.query()
          .where('warehouseId', warehouse.id)
          .where('floorNumber', floorNumber)
          .first()
      : Promise.resolve(null)
    const [zones, floorPlan] = await Promise.all([zoneQuery, floorPlanQuery])

    const [locationCounts, itemCounts] = await Promise.all([
      db.from('warehouse_locations').select('zone_id').count('*', 'total').groupBy('zone_id'),
      db
        .from('stock_units')
        .select('l.zone_id')
        .join('warehouse_locations as l', 'l.id', '=', 'stock_units.warehouse_location_id')
        .where('stock_units.warehouse_id', warehouse.id)
        .where('stock_units.status', StockUnitStatus.stored)
        .groupBy('l.zone_id'),
    ])

    const locationCountByZone = new Map(
      locationCounts.map((row) => [String(row.zone_id), Number(row.total)])
    )
    const itemCountByZone = new Map(
      itemCounts.map((row) => [String(row.zone_id), Number(row.total)])
    )

    const zonesWithRelatedData = zones.map((zone) => ({
      ...zone.serialize(),
      totalChild: locationCountByZone.get(String(zone.id)) ?? 0,
      totalItem: itemCountByZone.get(String(zone.id)) ?? 0,
    }))

    return {
      warehouse,
      zones: zonesWithRelatedData,
      floorPlan,
    }
  }

  async uploadFloorPlan({ params, request, response }: HttpContext) {
    await Warehouse.findOrFail(params.id)
    const floorNumber = parseFloorNumber(params.floorNumber)

    if (!floorNumber) {
      return response.badRequest({ message: 'Nomor lantai tidak valid.' })
    }

    const file = request.file('file', floorPlanImageOptions)
    if (!file?.isValid) {
      return response.badRequest({
        message: 'Denah wajib berupa JPG, PNG, atau WebP maksimal 10 MB.',
      })
    }

    const layout = {
      xPosition: clampNumber(request.input('xPosition'), 0, -10_000, 10_000),
      yPosition: clampNumber(request.input('yPosition'), 0, -10_000, 10_000),
      width: clampNumber(request.input('width'), 800, 40, 10_000),
      height: clampNumber(request.input('height'), 600, 40, 10_000),
      opacity: clampNumber(request.input('opacity'), 0.5, 0.1, 1),
    }

    const floorPlan = await WarehouseFloorPlanService.saveOrReplace(
      params.id,
      floorNumber,
      file,
      layout
    )
    return response.created(floorPlan)
  }

  async updateFloorPlan({ params, request, response }: HttpContext) {
    const floorNumber = parseFloorNumber(params.floorNumber)
    if (!floorNumber) {
      return response.badRequest({ message: 'Nomor lantai tidak valid.' })
    }

    const floorPlan = await WarehouseFloorPlan.query()
      .where('warehouseId', params.id)
      .where('floorNumber', floorNumber)
      .firstOrFail()
    const payload = await updateWarehouseFloorPlanLayoutValidator.validate(request.all())

    floorPlan.merge(payload)
    await floorPlan.save()
    return floorPlan
  }

  async deleteFloorPlan({ params, response }: HttpContext) {
    const floorNumber = parseFloorNumber(params.floorNumber)
    if (!floorNumber) {
      return response.badRequest({ message: 'Nomor lantai tidak valid.' })
    }

    const floorPlan = await WarehouseFloorPlan.query()
      .where('warehouseId', params.id)
      .where('floorNumber', floorNumber)
      .firstOrFail()

    await WarehouseFloorPlanService.delete(floorPlan)
    return response.ok({ message: 'Denah berhasil dihapus.' })
  }

  async createZone({ request, params: { id } }: HttpContext) {
    const payload = await createWarehouseZoneValidator.validate(request.all())
    await WarehouseZone.create({ ...payload, warehouseId: id })
    return 'Ok'
  }

  async saveZoneLayout({ request, response }: HttpContext) {
    const { zones } = request.only(['zones'])

    await db.transaction(async (trx) => {
      for (const z of zones) {
        await trx.from('warehouse_zones').where('id', z.id).update({
          x_position: z.x_position,
          y_position: z.y_position,
          width: z.width,
          height: z.height,
        })
      }
    })

    return response.ok({ success: true })
  }

  async saveLocationLayout({ request, response }: HttpContext) {
    const { locations } = request.only(['locations'])

    await db.transaction(async (trx) => {
      for (const z of locations) {
        await trx.from('warehouse_locations').where('id', z.id).update({
          x_position: z.x_position,
          y_position: z.y_position,
          width: z.width,
          height: z.height,
        })
      }
    })

    return response.ok({ success: true })
  }
}
