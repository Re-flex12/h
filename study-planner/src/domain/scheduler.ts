import { addDays, daysBetween, weekdayOf } from './dates'
import {
  SESSIONS_NEEDED,
  type Availability,
  type LocalDate,
  type PlannedSession,
  type Strength,
  type Subject,
} from './types'

/** Days aim for at most this many sessions, and go over only when the work needs it. */
export const DAILY_TARGET = 3
/** Preferred minimum number of days between two sessions on one topic. */
const PREFERRED_GAP = 2
/** Safety limit, so a mistyped year can't make the planner walk through centuries. */
const MAX_HORIZON_DAYS = 730

const WEAKNESS: Record<Strength, number> = SESSIONS_NEEDED

export interface TopicProgress {
  /** Sessions finished with "Got it". */
  gotIt: number
  /** All logged sittings, whatever the outcome. */
  logged: number
  lastStudied: LocalDate | null
}

export interface ScheduleInput {
  subjects: Subject[]
  progress: ReadonlyMap<string, TopicProgress>
  availability: Availability
  sessionMinutes: number
  today: LocalDate
  /** Minutes and sessions already used up today. */
  usedToday?: { minutes: number; sessions: number }
  /**
   * Sessions still to do today that must stay where they are. When given, new
   * work goes to later days, and only lands on today if nowhere else fits.
   */
  keepToday?: PlannedSession[]
}

interface Work {
  topicId: string
  subjectId: string
  weakness: number
  /** Index of the exam day; sessions must land on an earlier index. */
  deadline: number
  /** Sessions still to place. */
  remaining: number
  /** How many sessions precede the next one, so repeats rank below first passes. */
  round: number
  /** Day index of the latest session, or null. */
  last: number | null
  logged: number
}

export function sessionsRemaining(strength: Strength, progress?: TopicProgress): number {
  return Math.max(0, SESSIONS_NEEDED[strength] - (progress?.gotIt ?? 0))
}

/**
 * Builds the study schedule from `today` onwards. Pure and deterministic.
 *
 * Guarantees: no session on or after its exam, no day over its available
 * minutes, and work is only left out when it truly cannot fit. Callers find
 * what was left out by comparing the result with `sessionsRemaining`.
 */
export function buildSchedule(input: ScheduleInput): PlannedSession[] {
  const { sessionMinutes, today, keepToday } = input
  const kept = keepToday ?? []
  const work = collectWork(input, kept)
  const horizon = Math.max(0, ...work.map((w) => w.deadline))
  const used = input.usedToday ?? { minutes: 0, sessions: 0 }

  // How many sessions each day can hold, and how many it already has.
  const capacity: number[] = []
  const load: number[] = []
  for (let day = 0; day < horizon; day++) {
    let minutes = input.availability[weekdayOf(addDays(today, day))] ?? 0
    if (day === 0) minutes -= used.minutes + kept.reduce((sum, s) => sum + s.minutes, 0)
    capacity.push(Math.max(0, Math.floor(minutes / sessionMinutes)))
    load.push(day === 0 ? used.sessions + kept.length : 0)
  }

  const deadlines = [...new Set(work.map((w) => w.deadline))].sort((a, b) => a - b)
  leaveOutWhatCannotFit(work, deadlines, capacity)
  const slots = chooseSlots(work, deadlines, capacity, load, keepToday !== undefined)
  const days = fillSlots(work, deadlines, slots, kept)
  separateRepeats(days, capacity, kept, keepToday !== undefined)

  const nextNumber = new Map(work.map((w) => [w.topicId, w.logged]))
  const toSession = (w: Work, day: number): PlannedSession => {
    const n = nextNumber.get(w.topicId)!
    nextNumber.set(w.topicId, n + 1)
    return {
      id: `${w.topicId}#${n}`,
      subjectId: w.subjectId,
      topicId: w.topicId,
      date: addDays(today, day),
      minutes: sessionMinutes,
    }
  }
  // Kept sessions are renumbered with the rest so ids stay unique per topic.
  const keptAgain = kept.map((s) => {
    const n = nextNumber.get(s.topicId)
    if (n === undefined) return s
    nextNumber.set(s.topicId, n + 1)
    return { ...s, id: `${s.topicId}#${n}` }
  })
  return [...keptAgain, ...days.flatMap((day, i) => day.map((w) => toSession(w, i)))]
}

function collectWork({ subjects, progress, today }: ScheduleInput, kept: PlannedSession[]): Work[] {
  const work: Work[] = []
  for (const subject of subjects) {
    const deadline = Math.min(daysBetween(today, subject.examDate), MAX_HORIZON_DAYS)
    if (deadline <= 0) continue
    for (const topic of subject.topics) {
      const done = progress.get(topic.id)
      const keptCount = kept.filter((s) => s.topicId === topic.id).length
      const remaining = sessionsRemaining(topic.strength, done) - keptCount
      if (remaining <= 0 && keptCount === 0) continue
      work.push({
        topicId: topic.id,
        subjectId: subject.id,
        weakness: WEAKNESS[topic.strength],
        deadline,
        remaining: Math.max(0, remaining),
        round: (done?.gotIt ?? 0) + keptCount,
        last: keptCount ? 0 : done?.lastStudied ? daysBetween(today, done.lastStudied) : null,
        logged: done?.logged ?? 0,
      })
    }
  }
  return work
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
const dueBy = (work: Work[], deadline: number) =>
  sum(work.filter((w) => w.deadline <= deadline).map((w) => w.remaining))

/**
 * Where there are more sessions before an exam than room for them, gives up
 * the least valuable: later repeats first, then stronger topics, then later exams.
 */
function leaveOutWhatCannotFit(work: Work[], deadlines: number[], capacity: number[]) {
  for (const deadline of deadlines) {
    const room = sum(capacity.slice(0, deadline))
    for (let excess = dueBy(work, deadline) - room; excess > 0; excess--) {
      const lastRound = (w: Work) => w.round + w.remaining
      const least = work
        .filter((w) => w.deadline <= deadline && w.remaining > 0)
        .reduce((a, b) => {
          const order =
            lastRound(b) - lastRound(a) || a.weakness - b.weakness || b.deadline - a.deadline
          return order >= 0 ? b : a
        })
      least.remaining--
    }
  }
}

/**
 * Picks how many sessions to aim for each day: up to DAILY_TARGET, then the
 * lightest days are topped up until everything due before each exam has room.
 */
function chooseSlots(
  work: Work[],
  deadlines: number[],
  capacity: number[],
  load: number[],
  todayLast: boolean,
): number[] {
  const slots = capacity.map((room, day) =>
    todayLast && day === 0 ? 0 : Math.min(room, Math.max(0, DAILY_TARGET - load[day]!)),
  )
  for (const deadline of deadlines) {
    let short = dueBy(work, deadline) - sum(slots.slice(0, deadline))
    for (; short > 0; short--) {
      let best = -1
      let bestLoad = Infinity
      for (let day = 0; day < deadline; day++) {
        if (slots[day]! >= capacity[day]!) continue
        const total = todayLast && day === 0 ? 1e6 : load[day]! + slots[day]!
        if (total < bestLoad) [best, bestLoad] = [day, total]
      }
      slots[best]!++
    }
  }
  return slots
}

function fillSlots(
  work: Work[],
  deadlines: number[],
  slots: number[],
  kept: PlannedSession[],
): Work[][] {
  const days: Work[][] = slots.map(() => [])

  for (let day = 0; day < slots.length && work.some((w) => w.remaining > 0); day++) {
    const subjectsToday = new Map<string, number>()
    if (day === 0) {
      for (const s of kept) subjectsToday.set(s.subjectId, (subjectsToday.get(s.subjectId) ?? 0) + 1)
    }

    for (let used = 0; used < slots[day]!; used++) {
      const roomBefore = (deadline: number) => sum(slots.slice(day, deadline)) - used
      // If the work due by some exam needs every slot left before it, this slot must go to that work.
      const tight = deadlines.find((d) => {
        const due = d > day ? dueBy(work, d) : 0
        return due > 0 && due >= roomBefore(d)
      })

      const candidates = work
        .filter((w) => w.remaining > 0 && w.deadline > day && (tight === undefined || w.deadline <= tight))
        .map((w) => {
          const gap = w.last === null ? Infinity : day - w.last
          const daysLeft = slots.slice(day, w.deadline).filter((n) => n > 0).length
          // Needs a session on every study day left to avoid doubling up.
          const cannotWait = gap > 0 && w.remaining >= daysLeft
          return {
            w,
            tier: cannotWait ? 0 : gap >= PREFERRED_GAP ? 1 : gap > 0 ? 2 : 3,
            sameSubject: subjectsToday.get(w.subjectId) ?? 0,
            value: (w.weakness * (1 + 14 / (w.deadline - day))) / (1 + w.round),
          }
        })
        // With slack to spare, leave the slot free rather than repeat a topic too soon.
        .filter((c) => tight !== undefined || c.tier <= 1)
        .sort((a, b) => a.tier - b.tier || a.sameSubject - b.sameSubject || b.value - a.value)

      const pick = candidates[0]?.w
      if (!pick) continue
      pick.remaining--
      pick.round++
      pick.last = day
      days[day]!.push(pick)
      subjectsToday.set(pick.subjectId, (subjectsToday.get(pick.subjectId) ?? 0) + 1)
    }
  }
  return days
}

/** If a topic still ended up twice on one day, moves or swaps the repeat to another day. */
function separateRepeats(
  days: Work[][],
  capacity: number[],
  kept: PlannedSession[],
  todayFixed: boolean,
) {
  const keptTopics = new Set(kept.map((s) => s.topicId))
  const has = (day: number, w: Work) =>
    days[day]!.includes(w) || (day === 0 && keptTopics.has(w.topicId))

  days.forEach((sessions, day) => {
    for (let i = sessions.length - 1; i >= 0; i--) {
      const topic = sessions[i]!
      const isRepeat = sessions.indexOf(topic) !== i || (day === 0 && keptTopics.has(topic.topicId))
      if (!isRepeat) continue

      const others = days.map((_, d) => d).filter((d) => d < topic.deadline && !has(d, topic))
      const open = others
        .filter((d) => days[d]!.length < capacity[d]! && !(todayFixed && d === 0))
        .sort((a, b) => days[a]!.length - days[b]!.length)[0]
      if (open !== undefined) {
        sessions.splice(i, 1)
        days[open]!.push(topic)
        continue
      }
      for (const d of others) {
        const j = days[d]!.findIndex((w) => day < w.deadline && !has(day, w))
        if (j < 0) continue
        sessions[i] = days[d]![j]!
        days[d]![j] = topic
        break
      }
    }
  })
}
