import vine from '@vinejs/vine'
import {
  MARKING_CODE_CITY_CODES,
  MARKING_CODE_SHIPMENT_METHODS,
} from '#services/marking_code_service'

export const createMarkingCodeValidator = vine.compile(
  vine.object({
    cityCode: vine.enum(MARKING_CODE_CITY_CODES),
    shipmentMethod: vine.enum(MARKING_CODE_SHIPMENT_METHODS),
    purchaseDetailIds: vine.array(vine.string()).minLength(1),
    cartonQty: vine.number().min(0).optional(),
  })
)
