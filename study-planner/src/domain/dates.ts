import type { LocalDate } from './types'

// Day arithmetic runs on UTC midnights so daylight-saving changes can never
// add or lose a day. Only toLocalDate looks at a time zone.

const DAY_MS = 86_400_000
const pad = (n: number, width = 2) => String(n).padStart(width, '0')

function toUtc(date: LocalDate): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1, d)
}

/** The calendar day of a moment (defaults to now), in the given time zone or else the device's own. */
export function toLocalDate(moment: Date = new Date(), timeZone?: string | null): LocalDate {
  if (timeZone) {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(moment)
    const get = (type: string) => parts.find((p) => p.type === type)!.value
    return `${get('year')}-${get('month')}-${get('day')}`
  }
  return `${pad(moment.getFullYear(), 4)}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10)
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS)
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(date: LocalDate): number {
  return new Date(toUtc(date)).getUTCDay()
}

export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false
  const time = toUtc(value)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
}

export function formatDate(date: LocalDate, style: 'short' | 'long' = 'short'): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: 'UTC',
    weekday: style,
    day: 'numeric',
    month: style,
  }).format(toUtc(date))
}

/** "Today", "Tomorrow" or a short date. */
export function relativeDay(date: LocalDate, today: LocalDate): string {
  const days = daysBetween(today, date)
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : formatDate(date)
}
