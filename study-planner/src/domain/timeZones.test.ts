import { describe, expect, it } from 'vitest'
import { toLocalDate } from './dates'
import { cityOf, isTimeZone, listTimeZones } from './timeZones'

describe('time zones', () => {
  it('gives each place its own calendar day', () => {
    const moment = new Date('2026-01-05T21:30:00Z')
    expect(toLocalDate(moment, 'Asia/Dubai')).toBe('2026-01-06')
    expect(toLocalDate(moment, 'America/New_York')).toBe('2026-01-05')
    expect(toLocalDate(new Date('2026-01-05T20:00:00Z'), 'Asia/Dubai')).toBe('2026-01-06')
  })

  it('lists zones by region with their current offset', () => {
    const groups = listTimeZones(new Date('2026-01-05T12:00:00Z'), null)
    const asia = groups.find((g) => g.region === 'Asia')!
    expect(asia.options).toContainEqual({ id: 'Asia/Dubai', label: 'Dubai (GMT+4)' })
    expect(groups.at(-1)!.region).toBe('Other')
  })

  it('names cities readably and rejects made-up zones', () => {
    expect(cityOf('America/Argentina/Buenos_Aires')).toBe('Buenos Aires')
    expect(isTimeZone('Mars/Base')).toBe(false)
  })
})
