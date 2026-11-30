import { DateOnly, ISODateTime } from '#types/date.type'
import dayjs from 'dayjs'

export function isoToDateOnly(value: ISODateTime): DateOnly {
  return dayjs(value).format('YYYY-MM-DD') as DateOnly
}

export function snakeToTitleCase(slug: string) {
  return slug
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
