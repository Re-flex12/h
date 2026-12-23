import { describe, expect, it } from 'vitest'
import { finishSession, findShortfall, replan, rollForward, studyStats } from './plan'
import { makeData, subject } from './testing'
import type { AppData, Outcome } from './types'

const MON = '2026-01-05'
const TUE = '2026-01-06'
const WED = '2026-01-07'

const finish = (data: AppData, outcome: Outcome, today = MON) =>
  finishSession(data, data.sessions[0]!, { outcome, minutes: 25, date: today }, today)
const countFor = (data: AppData, topicId: string) => data.sessions.filter((s) => s.topicId === topicId).length

describe('missed days', () => {
  const plan = replan(
    makeData({ subjects: [subject('Bio', '2026-01-20', 'weak', 'okay'), subject('Art', '2026-01-22', 'okay')] }),
    MON,
  )

  it('changes nothing when no session was missed', () => {
    const result = rollForward(plan, MON)
    expect(result.data).toBe(plan)
    expect(result.moved).toBe(0)
  })

  it('gives every missed session a new day', () => {
    const missed = plan.sessions.filter((s) => s.date < WED).length
    const result = rollForward(plan, WED)
    expect(missed).toBeGreaterThan(0)
    expect(result).toMatchObject({ moved: missed, unplaced: 0, closed: [] })
    expect(result.data.sessions).toHaveLength(plan.sessions.length)
    expect(result.data.sessions.every((s) => s.date >= WED)).toBe(true)
  })

  it('says so when missed sessions no longer fit', () => {
    const tight = replan(
      makeData({ subjects: [subject('Bio', WED, 'weak')], availability: [50, 50, 50, 50, 50, 50, 50] }),
      MON,
    )
    expect(findShortfall(tight, MON)).toEqual([])
    const result = rollForward(tight, TUE)
    expect(result.data.sessions).toHaveLength(2)
    expect(result.moved + result.unplaced).toBe(tight.sessions.filter((s) => s.date === MON).length)
    expect(findShortfall(result.data, TUE)).toMatchObject([{ count: 1 }])
  })

  it('reports sessions whose exam has arrived', () => {
    const result = rollForward(replan(makeData({ subjects: [subject('Bio', WED, 'okay')] }), MON), WED)
    expect(result).toMatchObject({ moved: 0, closed: [{ name: 'Bio', count: 2 }] })
    expect(result.data.sessions).toEqual([])
  })
})

describe('finishing a session', () => {
  const plan = replan(makeData({ subjects: [subject('Bio', '2026-01-20', 'weak', 'okay')] }), MON)
  const first = plan.sessions[0]!.topicId
  const before = countFor(plan, first)

  it('"Got it" completes it', () => {
    const next = finish(plan, 'got-it')
    expect(countFor(next, first)).toBe(before - 1)
    expect(countFor(replan(next, MON), first)).toBe(before - 1)
  })

  it('"Need more practice" completes it and adds one more on a later day', () => {
    const next = finish(plan, 'more-practice')
    expect(countFor(next, first)).toBe(before)
    expect(next.sessions.filter((s) => s.topicId === first).every((s) => s.date > MON)).toBe(true)
    expect(studyStats(next).topicsCovered).toBe(1)
  })

  it('"Didn\'t finish" moves it to a later day without counting it as covered', () => {
    const next = finish(plan, 'unfinished')
    expect(countFor(next, first)).toBe(before)
    expect(next.sessions.filter((s) => s.topicId === first).every((s) => s.date > MON)).toBe(true)
    expect(studyStats(next)).toMatchObject({ topicsCovered: 0, minutesStudied: 25 })
  })

  it("leaves the rest of today's sessions alone", () => {
    const rest = plan.sessions.filter((s) => s.date === MON).slice(1).map((s) => s.topicId)
    const next = finish(plan, 'more-practice')
    expect(next.sessions.filter((s) => s.date === MON).map((s) => s.topicId)).toEqual(rest)
  })

  it('uses spare time today when the exam is tomorrow', () => {
    const last = replan(makeData({ subjects: [subject('Bio', TUE, 'strong')] }), MON)
    expect(finish(last, 'unfinished').sessions).toMatchObject([{ date: MON }])
  })

  it('reports the extra session when it has nowhere to go', () => {
    const last = replan(
      makeData({ subjects: [subject('Bio', TUE, 'strong')], availability: [25, 25, 25, 25, 25, 25, 25] }),
      MON,
    )
    const next = finish(last, 'more-practice')
    expect(next.sessions).toEqual([])
    expect(findShortfall(next, MON)).toMatchObject([{ count: 1 }])
  })

  it('works after the plan was rebuilt under a running timer', () => {
    const session = { ...plan.sessions[0]!, id: 'old-id' }
    const next = finishSession(plan, session, { outcome: 'got-it', minutes: 25, date: MON }, MON)
    expect(countFor(next, first)).toBe(before - 1)
  })
})

describe('findShortfall', () => {
  it('accounts for every session that is needed', () => {
    const data = replan(
      makeData({
        subjects: [subject('Bio', '2026-01-08', 'weak', 'weak', 'okay'), subject('Art', '2026-01-09', 'weak')],
        availability: [25, 25, 25, 25, 25, 25, 25],
      }),
      MON,
    )
    const missing = findShortfall(data, MON).reduce((sum, s) => sum + s.count, 0)
    expect(data.sessions.length + missing).toBe(11)
    expect(data.sessions).toHaveLength(4)
  })

  it('ignores exams that have passed', () => {
    expect(findShortfall(makeData({ subjects: [subject('Bio', MON, 'weak')] }), MON)).toEqual([])
  })
})
