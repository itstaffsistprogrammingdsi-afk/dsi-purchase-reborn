export type AiFieldConfidence = {
  name: number
  dimensions: number
  color: number
  shape: number
  category: number
  type: number
}

export type AiProductPrediction = {
  name: string
  code?: string | null
  tradeName: string | null
  description: string | null
  lengthCm: number | null
  widthCm: number | null
  heightCm: number | null
  diameterCm?: number | null
  moq?: number | null
  notes?: string | null
  color: string | null
  shape: string | null
  categoryId: string | null
  typeId: string | null
  confidence: AiFieldConfidence
  uncertaintyNotes: string[]
}
