import type WarehouseZone from '#models/warehouse_zone'
import env from '#start/env'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import { resolveUploadPath } from './upload_path.js'

export type WarehouseRackPhotoLayout = {
  xPosition: number
  yPosition: number
  width: number
  height: number
  opacity: number
}

const rackPhotoFolder = 'warehouse-rack-photos'

export class WarehouseRackPhotoService {
  static async saveOrReplace(
    zone: WarehouseZone,
    file: MultipartFile,
    layout: WarehouseRackPhotoLayout
  ) {
    const targetPath = resolveUploadPath(rackPhotoFolder)
    const fileName = `${zone.id}_${crypto.randomUUID()}.${file.extname}`
    const imagePath = `uploads/${rackPhotoFolder}/${fileName}`
    const previousImagePath = zone.rackImagePath

    await file.move(targetPath, { name: fileName })

    try {
      zone.merge({
        rackImagePath: imagePath,
        rackImageOriginalName: file.clientName,
        rackImageXPosition: layout.xPosition,
        rackImageYPosition: layout.yPosition,
        rackImageWidth: layout.width,
        rackImageHeight: layout.height,
        rackImageOpacity: layout.opacity,
      })
      await zone.save()

      if (previousImagePath && previousImagePath !== imagePath) {
        await this.deleteFile(previousImagePath)
      }

      return zone
    } catch (error) {
      await this.deleteFile(imagePath)
      throw error
    }
  }

  static async remove(zone: WarehouseZone) {
    const previousImagePath = zone.rackImagePath
    zone.merge({
      rackImagePath: null,
      rackImageOriginalName: null,
      rackImageXPosition: 0,
      rackImageYPosition: 0,
      rackImageWidth: 800,
      rackImageHeight: 600,
      rackImageOpacity: 0.5,
    })
    await zone.save()

    if (previousImagePath) {
      await this.deleteFile(previousImagePath)
    }

    return zone
  }

  static async deleteFile(imagePath: string) {
    const relativePath = imagePath.replace(/^uploads\//, '')
    await fs.unlink(join(env.get('UPLOAD_PATH'), relativePath)).catch(() => undefined)
  }
}
