import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, weekdayOf } from './dates'
import { buildSchedule, type ScheduleInput } from './scheduler'
import { subject } from './testing'
import { SESSIONS_NEEDED, type Availability, type PlannedSession, type Strength } from './types'

const MONDAY = '2026-01-05'

const schedule = (input: Partial<ScheduleInput>) =>
  buildSchedule({
    subjects: [],
    progress: new Map(),
    availability: [75, 75, 75, 75, 75, 75, 75],
    sessionMinutes: 25,
    today: MONDAY,
    ...input,
  })

const groupBy = (sessions: PlannedSession[], key: 'date' | 'topicId' | 'subjectId') =>
  Map.groupBy(sessions, (s) => s[key])
const datesOf = (sessions: PlannedSession[], topicId: string) =>
  sessions.filter((s) => s.topicId === topicId).map((s) => s.date)

describe('buildSchedule', () => {
  it('returns nothing for an empty plan or a subject without topics', () => {
    expect(schedule({})).toEqual([])
    expect(schedule({ subjects: [subject('Bio', '2026-01-20')] })).toEqual([])
  })

  it('gives weak topics 3 sessions, okay 2 and strong 1', () => {
    const s = schedule({ subjects: [subject('Bio', '2026-02-20', 'weak', 'okay', 'strong')] })
    expect(datesOf(s, 'Bio-0')).toHaveLength(3)
    expect(datesOf(s, 'Bio-1')).toHaveLength(2)
    expect(datesOf(s, 'Bio-2')).toHaveLength(1)
    expect(s.every((x) => x.minutes === 25)).toBe(true)
  })

  it('leaves a gap between repeats when there is time', () => {
    const dates = datesOf(schedule({ subjects: [subject('Bio', '2026-01-20', 'weak')] }), 'Bio-0')
    expect(daysBetween(dates[0]!, dates[1]!)).toBeGreaterThanOrEqual(2)
    expect(daysBetween(dates[1]!, dates[2]!)).toBeGreaterThanOrEqual(2)
  })

  it('still uses separate days when the exam is close', () => {
    const s = schedule({ subjects: [subject('Bio', '2026-01-08', 'weak', 'weak')] })
    for (const id of ['Bio-0', 'Bio-1']) {
      expect(new Set(datesOf(s, id))).toEqual(new Set(['2026-01-05', '2026-01-06', '2026-01-07']))
    }
  })

  it('doubles up on one day only when there is no other day', () => {
    const s = schedule({ subjects: [subject('Bio', '2026-01-06', 'weak')] })
    expect(datesOf(s, 'Bio-0')).toEqual([MONDAY, MONDAY, MONDAY])
  })

  it('aims for 3 sessions a day even when more time is free', () => {
    const s = schedule({
      subjects: [subject('Bio', '2026-02-20', 'weak', 'weak', 'weak', 'weak')],
      availability: [300, 300, 300, 300, 300, 300, 300],
    })
    for (const day of groupBy(s, 'date').values()) expect(day.length).toBeLessThanOrEqual(3)
  })

  it('uses the extra time when 3 a day would not be enough', () => {
    const s = schedule({
      subjects: [subject('Bio', '2026-01-08', 'weak', 'weak', 'weak', 'weak')],
      availability: [300, 300, 300, 300, 300, 300, 300],
    })
    expect(s).toHaveLength(12)
  })

  describe('days off', () => {
    it('schedules nothing on days with zero minutes', () => {
      const s = schedule({
        subjects: [subject('Bio', '2026-02-20', 'weak', 'weak', 'okay')],
        availability: [0, 50, 0, 50, 0, 50, 0],
      })
      expect(s).toHaveLength(8)
      expect(s.every((x) => [1, 3, 5].includes(weekdayOf(x.date)))).toBe(true)
    })

    it('treats less than one session of time as a day off', () => {
      expect(
        schedule({ subjects: [subject('Bio', '2026-02-20', 'weak')], availability: [20, 20, 20, 20, 20, 20, 20] }),
      ).toEqual([])
    })

    it('returns nothing when every day is off', () => {
      expect(
        schedule({ subjects: [subject('Bio', '2026-02-20', 'weak')], availability: [0, 0, 0, 0, 0, 0, 0] }),
      ).toEqual([])
    })
  })

  describe('exam dates', () => {
    it('ignores exams that are today or in the past', () => {
      const s = schedule({
        subjects: [
          subject('Past', '2026-01-01', 'weak'),
          subject('Today', MONDAY, 'weak'),
          subject('Next', '2026-01-20', 'strong'),
        ],
      })
      expect(s.map((x) => x.subjectId)).toEqual(['Next'])
    })

    it('uses the day before an exam but never the exam day', () => {
      const s = schedule({ subjects: [subject('Bio', '2026-01-07', 'okay', 'okay', 'okay')] })
      expect(new Set(s.map((x) => x.date))).toEqual(new Set(['2026-01-05', '2026-01-06']))
    })

    it('copes with a date absurdly far away', () => {
      expect(schedule({ subjects: [subject('Bio', '9999-12-31', 'weak')] })).toHaveLength(3)
    })
  })

  describe('several exams', () => {
    it('starts with the nearer exam when ratings match', () => {
      const s = schedule({
        subjects: [subject('Late', '2026-02-20', 'okay'), subject('Soon', '2026-01-12', 'okay')],
      })
      expect(s[0]!.subjectId).toBe('Soon')
    })

    it('starts with the weaker topic when exams match', () => {
      const s = schedule({ subjects: [subject('Bio', '2026-01-20', 'strong', 'okay', 'weak')] })
      expect(s[0]!.topicId).toBe('Bio-2')
    })

    it('mixes subjects within a day', () => {
      const s = schedule({
        subjects: [subject('Bio', '2026-01-20', 'weak', 'weak'), subject('Art', '2026-01-25', 'weak', 'weak')],
      })
      expect(new Set(s.filter((x) => x.date === MONDAY).map((x) => x.subjectId)).size).toBe(2)
    })

    it('fits a distant exam around a near one without losing either', () => {
      const s = schedule({
        subjects: [subject('Far', '2026-02-20', 'weak', 'weak'), subject('Near', '2026-01-08', 'weak', 'weak', 'weak')],
      })
      expect(s.filter((x) => x.subjectId === 'Near')).toHaveLength(9)
      expect(s.filter((x) => x.subjectId === 'Far')).toHaveLength(6)
    })
  })

  describe('not enough time', () => {
    it('fills every slot and gives up repeats before first sessions', () => {
      const s = schedule({
        subjects: [subject('Bio', '2026-01-07', 'weak', 'weak', 'okay', 'strong')],
        availability: [50, 50, 50, 50, 50, 50, 50],
      })
      expect(s).toHaveLength(4)
      expect(new Set(s.map((x) => x.topicId)).size).toBe(4)
    })

    it('prefers weaker topics when even first sessions cannot all fit', () => {
      const s = schedule({
        subjects: [subject('Bio', '2026-01-06', 'strong', 'weak')],
        availability: [25, 25, 25, 25, 25, 25, 25],
      })
      expect(s.map((x) => x.topicId)).toEqual(['Bio-1'])
    })
  })

  it('counts time already used today', () => {
    const s = schedule({
      subjects: [subject('Bio', '2026-01-06', 'weak')],
      usedToday: { minutes: 50, sessions: 2 },
    })
    expect(s).toHaveLength(1)
  })

  it('always keeps its promises on random plans', () => {
    let seed = 42
    const random = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return Math.floor((seed / 2147483648) * n)
    }
    const strengths: Strength[] = ['weak', 'okay', 'strong']
    for (let run = 0; run < 600; run++) {
      const subjects = Array.from({ length: 1 + random(4) }, (_, i) =>
        subject(
          `S${i}`,
          addDays(MONDAY, random(20) - 2),
          ...Array.from({ length: random(6) }, () => strengths[random(3)]!),
        ),
      )
      const availability = Array.from({ length: 7 }, () => random(8) * 20) as Availability
      const s = schedule({ subjects, availability })

      expect(new Set(s.map((x) => x.id)).size).toBe(s.length)
      for (const [date, day] of groupBy(s, 'date')) {
        expect(day.length * 25).toBeLessThanOrEqual(availability[weekdayOf(date)]!)
      }
      for (const x of s) {
        expect(x.date >= MONDAY && x.date < subjects.find((y) => y.id === x.subjectId)!.examDate).toBe(true)
      }

      // The best possible count: walk the days, serving the earliest open exam first.
      const due = subjects
        .map((y) => ({ examDate: y.examDate, n: y.topics.reduce((a, t) => a + SESSIONS_NEEDED[t.strength], 0) }))
        .sort((a, b) => a.examDate.localeCompare(b.examDate))
      let possible = 0
      for (let d = 0; d < 20; d++) {
        const date = addDays(MONDAY, d)
        for (let slot = Math.floor(availability[weekdayOf(date)]! / 25); slot > 0; slot--) {
          const next = due.find((y) => y.n > 0 && y.examDate > date)
          if (next) [next.n, possible] = [next.n - 1, possible + 1]
        }
      }
      expect(s.length).toBe(possible)
    }
  })
})
