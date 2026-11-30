import { InboundSourceType } from '#types/enum.type'
import vine from '@vinejs/vine'

export const createInboundValidator = vine.compile(
  vine.object({
    warehouseId: vine.string(),
    sourceType: vine.enum(InboundSourceType).optional(),
    sourceId: vine.string().optional(),
    receivedAt: vine.string().optional(),
    notes: vine.string().optional(),
    items: vine
      .array(
        vine.object({
          purchaseDetailId: vine.string(),
          expectedQty: vine.number().optional(),
          receivedQty: vine.number().min(0).optional(),
          notes: vine.string().optional(),
          componentReceipts: vine
            .array(
              vine.object({
                componentId: vine.string(),
                receivedQty: vine.number().min(0),
                goodQty: vine.number().min(0),
                rejectedQty: vine.number().min(0).optional(),
                notes: vine.string().optional(),
              })
            )
            .optional(),
        })
      )
      .minLength(1),
  })
)
