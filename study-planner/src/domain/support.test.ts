import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, isLocalDate, toLocalDate } from './dates'
import { replan } from './plan'
import { makeData, subject } from './testing'
import { elapsedMs, formatClock, isFinished, pauseTimer, remainingMs, resumeTimer, startTimer, studiedAt } from './timer'
import { parseAppData } from './validate'

const MINUTE = 60_000

describe('dates', () => {
  it('uses the local calendar day, not the UTC one', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
    expect(toLocalDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })

  it('counts days across daylight saving, months and leap years', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('rejects dates that do not exist', () => {
    expect(isLocalDate('2026-02-30')).toBe(false)
    expect(isLocalDate('0020-01-01')).toBe(false)
    expect(isLocalDate('2026-02-28')).toBe(true)
  })
})

describe('timer', () => {
  const session = { id: 'a#0', topicId: 'a', subjectId: 'b', date: '2026-01-05', minutes: 25 }

  it('is right after a long gap without ticks', () => {
    const timer = startTimer(session, 25, 0)
    expect(remainingMs(timer, 10 * MINUTE)).toBe(15 * MINUTE)
    expect(isFinished(timer, 60 * MINUTE)).toBe(true)
    expect(elapsedMs(timer, 60 * MINUTE)).toBe(25 * MINUTE)
    expect(studiedAt(timer, 60 * MINUTE)).toBe(25 * MINUTE)
  })

  it('does not count paused time', () => {
    const paused = pauseTimer(startTimer(session, 25, 0), 5 * MINUTE)
    expect(elapsedMs(paused, 90 * MINUTE)).toBe(5 * MINUTE)
    expect(elapsedMs(resumeTimer(paused, 90 * MINUTE), 91 * MINUTE)).toBe(6 * MINUTE)
  })

  it('ignores a clock that jumps backwards', () => {
    expect(elapsedMs(startTimer(session, 25, MINUTE), 0)).toBe(0)
  })

  it('formats as mm:ss', () => {
    expect(formatClock(25 * MINUTE)).toBe('25:00')
    expect(formatClock(1)).toBe('00:01')
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(120 * MINUTE)).toBe('120:00')
  })
})

describe('parseAppData', () => {
  const data = replan(makeData({ subjects: [subject('Bio', '2026-01-20', 'weak')] }), '2026-01-05')

  it('round-trips real data through JSON', () => {
    expect(parseAppData(JSON.parse(JSON.stringify(data)))).toEqual({ ok: true, data })
  })

  it.each([
    null,
    [],
    {},
    { ...data, version: 2 },
    { ...data, availability: [1, 2] },
    { ...data, sessionMinutes: 0 },
    { ...data, subjects: [{ ...data.subjects[0], examDate: 'soon' }] },
    { ...data, subjects: [data.subjects[0], data.subjects[0]] },
  ])('rejects bad data %#', (bad) => {
    expect(parseAppData(bad).ok).toBe(false)
  })
})
