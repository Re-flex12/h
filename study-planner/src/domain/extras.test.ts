import { describe, expect, it } from 'vitest'
import { quoteFor } from '../content/quotes'
import { clockElapsed, clockRest, DEFAULT_CLOCK, parseClock, pauseClock, readClock, skipPhase, startClock, type ClockState } from './clock'
import { addDays } from './dates'
import { finishSession, mergePlans, replan } from './plan'
import { makeData, subject } from './testing'
import { sortTodos } from './todos'
import type { Todo } from './types'
import { parseAppData } from './validate'

const MIN = 60_000
const MON = '2026-01-05'
const todo = (id: string, dueDate: string | null): Todo => ({
  id,
  list: 'homework',
  text: `Task ${id}`,
  done: false,
  dueDate,
  notes: 'Page 12',
  subjectId: 'Bio',
})

describe('timer page clock', () => {
  const pomodoro = startClock({ ...DEFAULT_CLOCK, settings: { ...DEFAULT_CLOCK.settings, focusMinutes: 50, restMinutes: 10 } }, 0)

  it('moves between focus and rest by itself, however long the tab slept', () => {
    expect(readClock(pomodoro, 0)).toMatchObject({ phase: 'focus', ms: 50 * MIN, round: 1 })
    expect(readClock(pomodoro, 50 * MIN)).toMatchObject({ phase: 'rest', ms: 10 * MIN, round: 1 })
    expect(readClock(pomodoro, 60 * MIN)).toMatchObject({ phase: 'focus', ms: 50 * MIN, round: 2 })
    expect(readClock(pomodoro, 175 * MIN)).toMatchObject({ phase: 'rest', ms: 5 * MIN, round: 3 })
  })

  it('skips to the next phase, running or paused', () => {
    expect(readClock(skipPhase(pomodoro, 20 * MIN), 20 * MIN)).toMatchObject({ phase: 'rest', ms: 10 * MIN })
    const paused = skipPhase(pauseClock(pomodoro, 55 * MIN), 99 * MIN)
    expect(readClock(paused, 500 * MIN)).toMatchObject({ phase: 'focus', ms: 50 * MIN, round: 2 })
  })

  it('counts down to zero and stops', () => {
    const c: ClockState = startClock({ ...DEFAULT_CLOCK, mode: 'countdown' }, 0)
    expect(readClock(c, 10 * MIN)).toMatchObject({ ms: 15 * MIN, finished: false })
    expect(readClock(c, 99 * MIN)).toMatchObject({ ms: 0, finished: true })
  })

  it('counts up without paused time', () => {
    const c = pauseClock(startClock({ ...DEFAULT_CLOCK, mode: 'stopwatch' }, 0), 3 * MIN)
    expect(clockElapsed(startClock(c, 60 * MIN), 62 * MIN)).toBe(5 * MIN)
  })

  it('counts rest while paused, and adds it up over several pauses', () => {
    let c = pauseClock(startClock({ ...DEFAULT_CLOCK, mode: 'stopwatch' }, 0), 10 * MIN)
    expect(clockRest(c, 14 * MIN)).toEqual({ current: 4 * MIN, total: 4 * MIN })
    c = startClock(c, 15 * MIN)
    expect(clockRest(c, 20 * MIN)).toEqual({ current: 0, total: 5 * MIN })
    c = pauseClock(c, 20 * MIN)
    expect(clockRest(c, 22 * MIN)).toEqual({ current: 2 * MIN, total: 7 * MIN })
    expect(clockElapsed(c, 22 * MIN)).toBe(15 * MIN)
  })

  it('opens a timer saved before rest was counted', () => {
    const { run } = parseClock({ ...DEFAULT_CLOCK, run: { startedAt: null, accumulatedMs: MIN } })
    expect(run).toEqual({ startedAt: null, accumulatedMs: MIN, pausedAt: null, restedMs: 0 })
  })

  it('falls back to defaults when saved settings are damaged', () => {
    expect(parseClock(null)).toEqual(DEFAULT_CLOCK)
    expect(parseClock({ ...DEFAULT_CLOCK, settings: { focusMinutes: 0 } })).toEqual(DEFAULT_CLOCK)
    expect(parseClock(JSON.parse(JSON.stringify(pomodoro)))).toEqual(pomodoro)
  })
})

describe('daily quote', () => {
  it('stays the same all day and changes the next', () => {
    expect(quoteFor(MON)).toBe(quoteFor(MON))
    for (let i = 0; i < 70; i++) expect(quoteFor(addDays(MON, i))).not.toBe(quoteFor(addDays(MON, i + 1)))
    expect(quoteFor('2020-02-02')).toBeTruthy()
  })

  it('changes every single day for three years, without repeating within 60 days', () => {
    const quotes = Array.from({ length: 1096 }, (_, i) => quoteFor(addDays(MON, i)))
    quotes.forEach((quote, i) => expect(quotes.slice(i + 1, i + 60)).not.toContain(quote))
  })
})

describe('mergePlans', () => {
  const base = replan(makeData({ subjects: [subject('Bio', '2026-01-20', 'weak')] }), MON)
  const studied = (id: string) =>
    finishSession(base, base.sessions[0]!, { id, outcome: 'got-it', minutes: 25, date: MON }, MON)

  it('keeps study history from both devices and plans only what is left', () => {
    const merged = mergePlans(studied('laptop'), studied('phone'), MON)
    expect(merged.log.map((e) => e.id).sort()).toEqual(['laptop', 'phone'])
    expect(merged.sessions).toHaveLength(1)
  })

  it('takes everything else from the newer copy', () => {
    const newer = { ...base, todos: [todo('1', null)] }
    expect(mergePlans(newer, base, MON)).toBe(newer)
  })
})

describe('to-dos', () => {
  it('opens plans saved before the to-do list existed', () => {
    const { todos: _, ...old } = makeData({})
    expect(parseAppData(old)).toMatchObject({ ok: true, data: { todos: [] } })
  })

  it('fills in what older to-dos lack and keeps what newer ones have', () => {
    const old = { id: '1', text: 'Print notes', done: true }
    const result = parseAppData({ ...makeData({}), todos: [old, todo('2', MON)] })
    expect(result).toMatchObject({
      ok: true,
      data: { todos: [{ ...old, list: 'todo', dueDate: null, notes: '', subjectId: null }, todo('2', MON)] },
    })
  })

  it('puts the soonest due first and undated ones last, in the order they were added', () => {
    const list = [todo('a', null), todo('b', '2026-01-09'), todo('c', null), todo('d', MON)]
    expect(sortTodos(list).map((t) => t.id)).toEqual(['d', 'b', 'a', 'c'])
  })

  it('rejects damaged ones', () => {
    expect(parseAppData({ ...makeData({}), todos: [{ id: '1' }] }).ok).toBe(false)
    expect(parseAppData({ ...makeData({}), todos: [todo('1', 'soon')] }).ok).toBe(false)
  })
})
