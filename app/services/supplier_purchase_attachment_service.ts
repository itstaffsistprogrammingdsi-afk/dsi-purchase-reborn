import SupplierPurchaseAttachment from '#models/supplier_purchase_attachment'
import env from '#start/env'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import fs from 'node:fs/promises'
import { join } from 'node:path'
import { resolveUploadPath } from './upload_path.js'

const attachmentFolder = 'supplier-purchase-attachments'

export class SupplierPurchaseAttachmentService {
  static async save(file: MultipartFile, supplierPurchaseId: string) {
    const fileName = `${supplierPurchaseId}_${crypto.randomUUID()}.${file.extname}`
    const targetPath = resolveUploadPath(attachmentFolder)

    await file.move(targetPath, { name: fileName })

    try {
      return await SupplierPurchaseAttachment.create({
        supplierPurchaseId,
        name: file.clientName,
        path: `uploads/${attachmentFolder}/${fileName}`,
        mimeType: file.type && file.subtype ? `${file.type}/${file.subtype}` : undefined,
        size: file.size,
      })
    } catch (error) {
      await fs.unlink(join(targetPath, fileName)).catch(() => undefined)
      throw error
    }
  }

  static async delete(attachment: SupplierPurchaseAttachment) {
    const relativePath = attachment.path.replace(/^uploads\//, '')
    const absolutePath = join(env.get('UPLOAD_PATH'), relativePath)

    await fs.unlink(absolutePath).catch(() => undefined)
    await attachment.delete()
  }
}
