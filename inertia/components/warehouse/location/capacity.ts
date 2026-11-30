type PhysicalDimensions = {
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
}

const cbmFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 6,
})

export function calculateLocationCapacity({ lengthCm, widthCm, heightCm }: PhysicalDimensions) {
  const length = Number(lengthCm ?? 0)
  const width = Number(widthCm ?? 0)
  const height = Number(heightCm ?? 0)

  if (length <= 0 || width <= 0 || height <= 0) return 0
  return (length * width * height) / 1_000_000
}

export function formatCbm(value?: number | null) {
  return `${cbmFormatter.format(Number(value ?? 0))} CBM`
}

export function formatDimensions(dimensions: PhysicalDimensions) {
  const { lengthCm, widthCm, heightCm } = dimensions

  if (!lengthCm || !widthCm || !heightCm) return 'Belum diatur'
  return `${lengthCm} × ${widthCm} × ${heightCm} cm`
}
