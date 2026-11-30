import vine from '@vinejs/vine'
import { Infer } from '@vinejs/vine/types'

const productSchema = vine.object({
  id: vine.string().optional(),
  name: vine
    .string()
    .trim()
    .unique(async (db, value, field) => {
      const query = db.from('products').whereILike('name', value)
      if (field.data.id) {
        query.whereNot('id', field.data.id)
      }
      return !(await query.first())
    }),
  code: vine
    .string()
    .trim()
    .unique(async (db, value, field) => {
      const query = db.from('products').whereILike('code', value)
      if (field.data.id) {
        query.whereNot('id', field.data.id)
      }
      return !(await query.first())
    })
    .optional(),
  tradeName: vine.string().optional(),
  description: vine.string().optional(),
  categoryId: vine.string(),
  typeId: vine.string().optional(),
  unitId: vine.string().optional(),
  allocation: vine.string().optional(),
  lengthCm: vine.number().positive().optional(),
  widthCm: vine.number().positive().optional(),
  heightCm: vine.number().positive().optional(),
  cbmPerUnit: vine.number().optional(),
  basePrice: vine.number().optional(),
  branchPickupPrice: vine.number().optional(),
  weightKg: vine.number().optional(),
  shape: vine.string().optional(),
  color: vine.string().optional(),
  components: vine
    .array(
      vine.object({
        code: vine.string().trim(),
        name: vine.string().trim(),
        quantityPerUnit: vine.number().positive(),
      })
    )
    .optional(),
})

export const createProductValidator = vine.compile(productSchema)

export type CreateProductValidator = Infer<typeof createProductValidator>

export const updateProductValidator = vine.compile(productSchema)
