import { CalculationResult } from './model.type.js'

export type CalculationResultWithRelations = CalculationResult & {
  ownerName: string
  templateName: string
}

export type ProductStock = {
  name: string
  path: string
  productId: string
  totalStock: number
}
