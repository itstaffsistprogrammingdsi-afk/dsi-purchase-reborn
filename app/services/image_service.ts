import Image from '#models/image'
import env from '#start/env'
import { ImageOwnerType } from '#types/enum.type'
import { MultipartFile } from '@adonisjs/core/bodyparser'
import { join } from 'node:path'
import { resolveUploadPath } from './upload_path.js'
import fs from 'node:fs/promises'

export class ImageService {
  static async saveOwnedImage(
    imageFile: MultipartFile,
    ownerType: ImageOwnerType,
    ownerId: string,
    role: 'front' | 'side' | 'other' = 'other',
    sortOrder = 0
  ) {
    const fileName = `${ownerId}_${crypto.randomUUID()}.${imageFile.extname}`
    const folder = ownerType === ImageOwnerType.product ? 'products' : ownerType
    await imageFile.move(resolveUploadPath(folder), { name: fileName })

    if (role !== 'other') {
      const previous = await Image.query()
        .where('ownerType', ownerType)
        .where('ownerId', ownerId)
        .where('role', role)
        .first()
      if (previous) await this.delete(previous)
    }

    return Image.create({
      ownerType,
      ownerId,
      path: `uploads/${folder}/${fileName}`,
      role,
      sortOrder,
      isPrimary: role === 'front',
    })
  }

  static async saveProductImage(imageFile: MultipartFile | null, productId: string) {
    if (!imageFile) return null
    return this.saveOwnedImage(imageFile, ImageOwnerType.product, productId, 'front')
  }

  static async delete(image: Image) {
    const relativePath = image.path.replace(/^uploads\//, '')
    const absolutePath = join(env.get('UPLOAD_PATH'), relativePath)
    await fs.unlink(absolutePath).catch(() => undefined)
    await image.delete()
  }
}
