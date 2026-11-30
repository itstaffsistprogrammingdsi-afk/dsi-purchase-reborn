import WarehouseZone from '#models/warehouse_zone'
import { WarehouseRackPhotoService } from '#services/warehouse_rack_photo_service'
import { updateWarehouseRackPhotoLayoutValidator } from '#validators/warehouse_rack_photo'
import { updateWarehouseZoneValidator } from '#validators/warehouse_zone'
import type { HttpContext } from '@adonisjs/core/http'

const rackPhotoOptions = { size: '10mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }

function clampNumber(value: unknown, fallback: number, min: number, max: number) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(Math.max(parsed, min), max)
}

export default class WarehouseZoneApiController {
  async index({ request }: HttpContext) {
    const warehouseId = request.input('warehouseId')
    const limit = request.input('limit', 30)

    const data = WarehouseZone.query()

    if (warehouseId) {
      data.where('warehouseId', warehouseId)
    }

    data.limit(limit)
    return await data
  }

  /**
   * Handle form submission for the create action
   */
  // async store({ request }: HttpContext) {
  //   const payload = await createWarehouseLocationValidator.validate(request.all())
  //   await WarehouseLocation.create(payload)
  //   return 'Ok'
  // }

  /**
   * Show individual record
   */
  async show({ params }: HttpContext) {
    const id = params.id ?? null
    const data = await WarehouseZone.find(id)
    return data
  }

  /**
   * Handle form submission for the edit action
   */
  async update({ params: { id }, request }: HttpContext) {
    const data = await WarehouseZone.findOrFail(id)
    const payload = await updateWarehouseZoneValidator.validate(request.all())
    data.merge(payload)
    await data.save()
    return { success: true }
  }

  async uploadRackPhoto({ params, request, response }: HttpContext) {
    const zone = await WarehouseZone.findOrFail(params.id)
    const file = request.file('file', rackPhotoOptions)

    if (!file?.isValid) {
      return response.badRequest({
        message: 'Foto rak wajib berupa JPG, PNG, atau WebP maksimal 10 MB.',
      })
    }

    const layout = {
      xPosition: clampNumber(request.input('xPosition'), 0, 0, 10_000),
      yPosition: clampNumber(request.input('yPosition'), 0, 0, 10_000),
      width: clampNumber(request.input('width'), 800, 40, 10_000),
      height: clampNumber(request.input('height'), 600, 40, 10_000),
      opacity: clampNumber(request.input('opacity'), 0.5, 0.1, 1),
    }

    return response.created(await WarehouseRackPhotoService.saveOrReplace(zone, file, layout))
  }

  async updateRackPhoto({ params, request }: HttpContext) {
    const zone = await WarehouseZone.findOrFail(params.id)
    const payload = await updateWarehouseRackPhotoLayoutValidator.validate(request.all())

    zone.merge({
      rackImageXPosition: payload.xPosition,
      rackImageYPosition: payload.yPosition,
      rackImageWidth: payload.width,
      rackImageHeight: payload.height,
      rackImageOpacity: payload.opacity,
    })
    await zone.save()
    return zone
  }

  async deleteRackPhoto({ params }: HttpContext) {
    const zone = await WarehouseZone.findOrFail(params.id)
    return WarehouseRackPhotoService.remove(zone)
  }

  async destroy({ params: { id } }: HttpContext) {
    const data = await WarehouseZone.findOrFail(id)
    const rackImagePath = data.rackImagePath
    await data.delete()
    if (rackImagePath) {
      await WarehouseRackPhotoService.deleteFile(rackImagePath)
    }
    return { success: true }
  }
}
