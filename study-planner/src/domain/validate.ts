import { isLocalDate } from './dates'
import {
  COLOURS,
  MAX_DAY_MINUTES,
  SESSIONS_NEEDED,
  type AppData,
  type Availability,
  type Colour,
  type LogEntry,
  type Outcome,
  type PlannedSession,
  type Strength,
  type Subject,
  type TimerState,
  type Todo,
  type Topic,
} from './types'

class InvalidData extends Error {}

type Raw = Record<string, unknown>

const fail = (what: string): never => {
  throw new InvalidData(what)
}
const object = (v: unknown, what: string): Raw =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : fail(what)
const list = (v: unknown, what: string): unknown[] => (Array.isArray(v) ? v : fail(what))
const text = (v: unknown, what: string): string =>
  typeof v === 'string' && v.trim() !== '' ? v : fail(what)
const number = (v: unknown, min: number, max: number, what: string): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : fail(what)
const date = (v: unknown, what: string): string => (isLocalDate(v) ? v : fail(what))
const oneOf = <T extends string>(v: unknown, options: readonly T[], what: string): T =>
  options.includes(v as T) ? (v as T) : fail(what)

const OUTCOMES: Outcome[] = ['got-it', 'more-practice', 'unfinished']
const STRENGTHS = Object.keys(SESSIONS_NEEDED) as Strength[]

function parseTopic(v: unknown): Topic {
  const t = object(v, 'a topic')
  return {
    id: text(t.id, 'a topic id'),
    name: text(t.name, 'a topic name'),
    strength: oneOf(t.strength, STRENGTHS, 'a topic rating'),
  }
}

function parseSubject(v: unknown): Subject {
  const s = object(v, 'a subject')
  return {
    id: text(s.id, 'a subject id'),
    name: text(s.name, 'a subject name'),
    colour: oneOf<Colour>(s.colour, COLOURS, 'a subject colour'),
    examDate: date(s.examDate, 'an exam date'),
    topics: list(s.topics, 'a topic list').map(parseTopic),
  }
}

function parseSession(v: unknown): PlannedSession {
  const s = object(v, 'a session')
  return {
    id: text(s.id, 'a session id'),
    subjectId: text(s.subjectId, 'a session subject'),
    topicId: text(s.topicId, 'a session topic'),
    date: date(s.date, 'a session date'),
    minutes: number(s.minutes, 1, MAX_DAY_MINUTES, 'a session length'),
  }
}

function parseLogEntry(v: unknown): LogEntry {
  const e = object(v, 'a study record')
  return {
    id: text(e.id, 'a study record id'),
    subjectId: text(e.subjectId, 'a study record subject'),
    topicId: text(e.topicId, 'a study record topic'),
    date: date(e.date, 'a study record date'),
    minutes: number(e.minutes, 0, 1440, 'a study record length'),
    plannedMinutes: number(e.plannedMinutes, 0, 1440, 'a study record length'),
    outcome: oneOf(e.outcome, OUTCOMES, 'a study record outcome'),
  }
}

function parseTodo(v: unknown): Todo {
  const t = object(v, 'a to-do')
  // Only the first three existed at first, so the rest may be missing.
  return {
    id: text(t.id, 'a to-do id'),
    text: text(t.text, 'a to-do'),
    done: t.done === true,
    list: t.list === 'homework' ? 'homework' : 'todo',
    dueDate: t.dueDate == null ? null : date(t.dueDate, 'a due date'),
    notes: typeof t.notes === 'string' ? t.notes : '',
    subjectId: typeof t.subjectId === 'string' ? t.subjectId : null,
  }
}

function parseTimer(v: unknown): TimerState | null {
  if (v === null || v === undefined) return null
  const t = object(v, 'the timer')
  return {
    session: parseSession(t.session),
    durationMs: number(t.durationMs, 1, 86_400_000, 'the timer length'),
    accumulatedMs: number(t.accumulatedMs, 0, 86_400_000, 'the timer progress'),
    startedAt: t.startedAt === null ? null : number(t.startedAt, 0, 8.64e15, 'the timer start'),
  }
}

export type ParseResult = { ok: true; data: AppData } | { ok: false; error: string }

/** Checks data from outside the app (a file, or storage) before anything uses it. */
export function parseAppData(value: unknown): ParseResult {
  try {
    const raw = object(value, 'the plan')
    if (raw.version !== 1) fail('the plan version')
    const subjects = list(raw.subjects, 'the subject list').map(parseSubject)
    const ids = subjects.flatMap((s) => [s.id, ...s.topics.map((t) => t.id)])
    if (new Set(ids).size !== ids.length) fail('duplicate subjects or topics')

    const days = list(raw.availability, 'the study minutes')
    if (days.length !== 7) fail('the study minutes')
    const topicIds = new Set(subjects.flatMap((s) => s.topics.map((t) => t.id)))
    const timer = parseTimer(raw.timer)
    return {
      ok: true,
      data: {
        version: 1,
        subjects,
        availability: days.map((d) => number(d, 0, MAX_DAY_MINUTES, 'the study minutes')) as Availability,
        sessionMinutes: number(raw.sessionMinutes, 5, 180, 'the session length'),
        sessions: list(raw.sessions, 'the schedule')
          .map(parseSession)
          .filter((s) => topicIds.has(s.topicId)),
        log: list(raw.log, 'the study history').map(parseLogEntry),
        // Plans saved before the to-do list existed don't have one.
        todos: list(raw.todos ?? [], 'the to-do list').map(parseTodo),
        timer: timer && topicIds.has(timer.session.topicId) ? timer : null,
      },
    }
  } catch (error) {
    if (error instanceof InvalidData) return { ok: false, error: error.message }
    throw error
  }
}
