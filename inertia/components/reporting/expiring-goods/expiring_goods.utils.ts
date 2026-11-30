import dayjs from 'dayjs'

export function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatDate(value: string) {
  return dayjs(value).format('DD MMM YYYY')
}

export function formatDaysUntilExpiry(value: number) {
  if (value < 0) {
    return `${Math.abs(value)} hari lewat`
  }

  if (value === 0) {
    return 'Hari ini'
  }

  return `${formatNumber(value)} hari lagi`
}
