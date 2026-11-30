import type { AxiosError } from 'axios'

export function getApiError(error: unknown) {
  return (error as AxiosError<{ message?: string }>).response?.data?.message ?? 'Operasi gagal'
}

export function calculatePurchaseTotal(items: Array<{ qty: number; pricePerUnit: number }>) {
  return items.reduce((total, item) => total + Number(item.qty) * Number(item.pricePerUnit), 0)
}

const confidenceLabels: Record<string, string> = {
  name: 'Nama',
  dimensions: 'Dimensi',
  color: 'Warna',
  shape: 'Bentuk',
  category: 'Kategori',
  type: 'Tipe',
}

export function summarizeConfidence(confidence?: Record<string, number> | null) {
  const entries = Object.entries(confidence ?? {}).filter(([, value]) => typeof value === 'number')
  if (!entries.length) return null

  const fields = entries
    .map(([key, value]) => ({
      key,
      label: confidenceLabels[key] ?? key,
      percent: Math.round(value * 100),
    }))
    .sort((a, b) => a.percent - b.percent)

  const percent = Math.round(
    fields.reduce((total, field) => total + field.percent, 0) / fields.length
  )
  return { percent, fields }
}

export function confidenceColor(percent: number) {
  if (percent >= 80) return 'green'
  if (percent >= 60) return 'gold'
  return 'red'
}
