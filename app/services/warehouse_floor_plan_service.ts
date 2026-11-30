import WarehouseFloorPlan from '#models/warehouse_floor_plan'
import env from '#start/env'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import { resolveUploadPath } from './upload_path.js'

export type WarehouseFloorPlanLayout = {
  xPosition: number
  yPosition: number
  width: number
  height: number
  opacity: number
}

const floorPlanFolder = 'warehouse-floor-plans'

export class WarehouseFloorPlanService {
  static async saveOrReplace(
    warehouseId: string,
    floorNumber: number,
    file: MultipartFile,
    layout: WarehouseFloorPlanLayout
  ) {
    const targetPath = resolveUploadPath(floorPlanFolder)
    const fileName = `${warehouseId}_${floorNumber}_${crypto.randomUUID()}.${file.extname}`
    const imagePath = `uploads/${floorPlanFolder}/${fileName}`

    await file.move(targetPath, { name: fileName })

    const existing = await WarehouseFloorPlan.query()
      .where('warehouseId', warehouseId)
      .where('floorNumber', floorNumber)
      .first()
    const previousImagePath = existing?.imagePath

    try {
      const floorPlan = existing ?? new WarehouseFloorPlan()
      floorPlan.merge({
        warehouseId,
        floorNumber,
        imagePath,
        originalName: file.clientName,
        ...layout,
      })
      await floorPlan.save()

      if (previousImagePath && previousImagePath !== imagePath) {
        await this.deleteFile(previousImagePath)
      }

      return floorPlan
    } catch (error) {
      await this.deleteFile(imagePath)
      throw error
    }
  }

  static async delete(floorPlan: WarehouseFloorPlan) {
    await this.deleteFile(floorPlan.imagePath)
    await floorPlan.delete()
  }

  private static async deleteFile(imagePath: string) {
    const relativePath = imagePath.replace(/^uploads\//, '')
    await fs.unlink(join(env.get('UPLOAD_PATH'), relativePath)).catch(() => undefined)
  }
}
