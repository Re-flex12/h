/** A calendar day in the student's own time zone, as YYYY-MM-DD. */
export type LocalDate = string

export type Strength = 'weak' | 'okay' | 'strong'
export type Outcome = 'got-it' | 'more-practice' | 'unfinished'

export const COLOURS = ['blue', 'green', 'orange', 'pink', 'purple', 'teal', 'red', 'grey'] as const
export type Colour = (typeof COLOURS)[number]

export interface Topic {
  id: string
  name: string
  strength: Strength
}

export interface Subject {
  id: string
  name: string
  colour: Colour
  examDate: LocalDate
  topics: Topic[]
}

/** Study minutes per weekday, indexed like Date.getDay(): 0 = Sunday. */
export type Availability = [number, number, number, number, number, number, number]

export interface PlannedSession {
  id: string
  subjectId: string
  topicId: string
  date: LocalDate
  minutes: number
}

/** One finished sitting. The log is the source of truth for progress. */
export interface LogEntry {
  id: string
  subjectId: string
  topicId: string
  date: LocalDate
  /** Minutes actually studied. */
  minutes: number
  /** Minutes the session was planned to take. */
  plannedMinutes: number
  outcome: Outcome
}

export type TodoList = 'todo' | 'homework'

/** Something the student wrote down themselves, separate from planned sessions. */
export interface Todo {
  id: string
  list: TodoList
  text: string
  done: boolean
  dueDate: LocalDate | null
  /** Extra information, or an empty string. */
  notes: string
  /** Homework can belong to a subject. The subject may since have been deleted. */
  subjectId: string | null
}

export interface TimerState {
  session: PlannedSession
  durationMs: number
  /** Focus time banked before the current run. */
  accumulatedMs: number
  /** Wall-clock start of the current run, or null when paused. */
  startedAt: number | null
}

export interface AppData {
  version: 1
  subjects: Subject[]
  availability: Availability
  sessionMinutes: number
  sessions: PlannedSession[]
  log: LogEntry[]
  timer: TimerState | null
  todos: Todo[]
}

export const DEFAULT_SESSION_MINUTES = 25
export const MAX_DAY_MINUTES = 720

/** How many sessions each rating needs in total. */
export const SESSIONS_NEEDED: Record<Strength, number> = { weak: 3, okay: 2, strong: 1 }

export function emptyData(): AppData {
  return {
    version: 1,
    subjects: [],
    availability: [75, 60, 60, 60, 60, 60, 75],
    sessionMinutes: DEFAULT_SESSION_MINUTES,
    sessions: [],
    log: [],
    timer: null,
    todos: [],
  }
}
