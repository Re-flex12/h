import { daysBetween } from './dates'
import { buildSchedule, sessionsRemaining, type TopicProgress } from './scheduler'
import type { AppData, LocalDate, LogEntry, Outcome, PlannedSession, Subject, Topic } from './types'

// Pure transitions on the whole saved document. Each returns a new one.

export function progressByTopic(log: LogEntry[]): Map<string, TopicProgress> {
  const progress = new Map<string, TopicProgress>()
  for (const entry of log) {
    const p = progress.get(entry.topicId) ?? { gotIt: 0, logged: 0, lastStudied: null }
    progress.set(entry.topicId, {
      gotIt: p.gotIt + (entry.outcome === 'got-it' ? 1 : 0),
      logged: p.logged + 1,
      lastStudied: !p.lastStudied || entry.date > p.lastStudied ? entry.date : p.lastStudied,
    })
  }
  return progress
}

/** Sessions can only go before the exam day, so an exam today counts as closed. */
export const isExamClosed = (subject: Subject, today: LocalDate) =>
  daysBetween(today, subject.examDate) <= 0

/** Rebuilds the schedule from today. `keepToday` leaves today's remaining sessions alone. */
export function replan(data: AppData, today: LocalDate, keepToday = false): AppData {
  const loggedToday = data.log.filter((e) => e.date === today)
  const topicIds = new Set(data.subjects.flatMap((s) => s.topics.map((t) => t.id)))
  return {
    ...data,
    timer: data.timer && topicIds.has(data.timer.session.topicId) ? data.timer : null,
    sessions: buildSchedule({
      subjects: data.subjects,
      progress: progressByTopic(data.log),
      availability: data.availability,
      sessionMinutes: data.sessionMinutes,
      today,
      usedToday: {
        // A session finished early still counts in full, so finishing early never adds work.
        minutes: loggedToday.reduce((sum, e) => sum + Math.max(e.minutes, e.plannedMinutes), 0),
        sessions: loggedToday.length,
      },
      keepToday: keepToday ? data.sessions.filter((s) => s.date === today) : undefined,
    }),
  }
}

export interface Shortfall {
  subject: Subject
  topic: Topic
  count: number
}

/** Sessions still needed for upcoming exams that have no place in the schedule. */
export function findShortfall(data: AppData, today: LocalDate): Shortfall[] {
  const progress = progressByTopic(data.log)
  return data.subjects
    .filter((s) => !isExamClosed(s, today))
    .flatMap((subject) =>
      subject.topics.map((topic) => ({
        subject,
        topic,
        count:
          sessionsRemaining(topic.strength, progress.get(topic.id)) -
          data.sessions.filter((s) => s.topicId === topic.id).length,
      })),
    )
    .filter((s) => s.count > 0)
}

export interface RollForward {
  data: AppData
  /** Missed sessions that now have a new day. */
  moved: number
  /** Missed sessions that no longer fit before their exam. */
  unplaced: number
  /** Subjects whose exam day arrived with sessions still in the plan. */
  closed: { name: string; count: number }[]
}

/** Run when the app opens or the date changes: gives sessions from past days a new day. */
export function rollForward(data: AppData, today: LocalDate): RollForward {
  const missed = data.sessions.filter((s) => s.date < today)
  if (missed.length === 0) return { data, moved: 0, unplaced: 0, closed: [] }

  const count = (list: { count: number }[]) => list.reduce((sum, s) => sum + s.count, 0)
  const closed = data.subjects
    .filter((s) => isExamClosed(s, today))
    .map((s) => ({ name: s.name, count: missed.filter((m) => m.subjectId === s.id).length }))
    .filter((s) => s.count > 0)
  const movable = missed.length - count(closed)
  const next = replan(data, today)
  const unplaced = Math.min(
    movable,
    Math.max(0, count(findShortfall(next, today)) - count(findShortfall(data, today))),
  )
  return { data: next, moved: movable - unplaced, unplaced, closed }
}

/** Records how a session went and updates the schedule to match. */
export function finishSession(
  data: AppData,
  session: PlannedSession,
  result: { outcome: Outcome; minutes: number; date: LocalDate; id?: string },
  today: LocalDate,
): AppData {
  // Sessions on one topic are interchangeable, so fall back to the topic if the plan was rebuilt meanwhile.
  let index = data.sessions.findIndex((s) => s.id === session.id)
  if (index < 0) index = data.sessions.findIndex((s) => s.topicId === session.topicId)

  const next: AppData = {
    ...data,
    timer: null,
    sessions: data.sessions.filter((_, i) => i !== index),
    log: [
      ...data.log,
      {
        id: result.id ?? `log-${data.log.length + 1}-${session.id}`,
        subjectId: session.subjectId,
        topicId: session.topicId,
        date: result.date,
        minutes: result.minutes,
        plannedMinutes: session.minutes,
        outcome: result.outcome,
      },
    ],
  }
  return result.outcome === 'got-it' ? next : replan(next, today, true)
}

/** Whether there is anything in the plan worth keeping. */
export const hasContent = (data: AppData) =>
  data.subjects.length > 0 || data.todos.length > 0 || data.log.length > 0

/**
 * Combines two copies that were edited on different devices. The newer copy
 * wins, but study history from both is kept so no studied time is lost.
 */
export function mergePlans(newer: AppData, older: AppData, today: LocalDate): AppData {
  const known = new Set(newer.log.map((e) => e.id))
  const extra = older.log.filter((e) => !known.has(e.id))
  if (extra.length === 0) return newer
  const log = [...newer.log, ...extra].sort((a, b) => a.date.localeCompare(b.date))
  return replan({ ...newer, log }, today)
}

export function studyStats(data: AppData) {
  const completed = new Set(data.log.filter((e) => e.outcome !== 'unfinished').map((e) => e.topicId))
  const topics = data.subjects.flatMap((s) => s.topics)
  return {
    topicsCovered: topics.filter((t) => completed.has(t.id)).length,
    topicsTotal: topics.length,
    minutesStudied: data.log.reduce((sum, e) => sum + e.minutes, 0),
  }
}

