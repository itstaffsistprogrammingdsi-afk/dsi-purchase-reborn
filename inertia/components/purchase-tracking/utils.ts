export function formatCurrency(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatNumber(value: number, maximumFractionDigits = 2) {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits,
  }).format(value)
}
