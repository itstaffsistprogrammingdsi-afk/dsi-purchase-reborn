import { ImageOwnerType } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createImageValidator = vine.compile(
  vine.object({
    ownerType: vine.enum(ImageOwnerType),
    ownerId: vine.string(),
    sortOrder: vine.number().optional(),
    isPrimary: vine.boolean().optional(),
    role: vine.enum(['front', 'side', 'other'] as const).optional(),
    file: vine.file({ size: '10mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }),
  })
)

// export const updateImageValidator = vine.compile(
//   vine.object({
//     id: vine.string(),
//     ownerType: vine.string(),
//     ownerId: vine.string(),
//     sortOrder: vine.number().optional(),
//     isPrimary: vine.boolean().optional(),
//   })
// )
