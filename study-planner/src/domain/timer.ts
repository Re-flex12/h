import type { PlannedSession, TimerState } from './types'

// The timer stores wall-clock times and never counts ticks, so throttled
// background tabs, sleep and page reloads don't affect its accuracy.

export function startTimer(session: PlannedSession, minutes: number, now: number): TimerState {
  return { session, durationMs: minutes * 60_000, accumulatedMs: 0, startedAt: now }
}

export function elapsedMs(timer: TimerState, now: number): number {
  const running = timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt)
  return Math.min(timer.durationMs, timer.accumulatedMs + running)
}

export const remainingMs = (timer: TimerState, now: number) => timer.durationMs - elapsedMs(timer, now)

export const isFinished = (timer: TimerState, now: number) => remainingMs(timer, now) <= 0

export function pauseTimer(timer: TimerState, now: number): TimerState {
  return { ...timer, accumulatedMs: elapsedMs(timer, now), startedAt: null }
}

export function resumeTimer(timer: TimerState, now: number): TimerState {
  return timer.startedAt === null ? { ...timer, startedAt: now } : timer
}

/** When the study happened: the moment the timer ran out, or now if it hasn't. */
export function studiedAt(timer: TimerState, now: number): number {
  if (timer.startedAt === null) return now
  return Math.min(now, timer.startedAt + timer.durationMs - timer.accumulatedMs)
}

/** mm:ss, rounded up so the display only reads 00:00 at the very end. */
export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
