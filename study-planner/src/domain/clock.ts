// The free-standing timer page: countdown, stopwatch and pomodoro. Like the
// session timer, everything is worked out from clock times, never from ticks.

export type ClockMode = 'pomodoro' | 'countdown' | 'stopwatch'

export interface ClockSettings {
  countdownMinutes: number
  focusMinutes: number
  restMinutes: number
  sound: boolean
}

export interface ClockState {
  mode: ClockMode
  settings: ClockSettings
  /** Null until started. */
  run: ClockRun | null
}

export interface ClockRun {
  /** When the current stretch began, or null while paused. */
  startedAt: number | null
  accumulatedMs: number
  /** When the current pause began, or null while running. */
  pausedAt: number | null
  /** Rest from earlier pauses. */
  restedMs: number
}

export const DEFAULT_CLOCK: ClockState = {
  mode: 'pomodoro',
  settings: { countdownMinutes: 25, focusMinutes: 25, restMinutes: 5, sound: true },
  run: null,
}

const MINUTE = 60_000

export const isValidMinutes = (n: number) => Number.isInteger(n) && n >= 1 && n <= 180

export function clockElapsed({ run }: ClockState, now: number): number {
  if (!run) return 0
  return run.accumulatedMs + (run.startedAt === null ? 0 : Math.max(0, now - run.startedAt))
}

/** Time spent paused: in the pause going on now, and altogether. */
export function clockRest({ run }: ClockState, now: number): { current: number; total: number } {
  if (!run) return { current: 0, total: 0 }
  const current = run.pausedAt === null ? 0 : Math.max(0, now - run.pausedAt)
  return { current, total: run.restedMs + current }
}

export interface ClockReading {
  phase: 'focus' | 'rest' | 'count'
  /** What the display shows: time left, or time gone for the stopwatch. */
  ms: number
  /** Pomodoro round, from 1. */
  round: number
  finished: boolean
  /** Changes whenever something ends, which is when the chime plays. */
  stage: number
}

export function readClock(state: ClockState, now: number): ClockReading {
  const elapsed = clockElapsed(state, now)
  const { countdownMinutes, focusMinutes, restMinutes } = state.settings
  if (state.mode === 'stopwatch') {
    return { phase: 'count', ms: elapsed, round: 1, finished: false, stage: 0 }
  }
  if (state.mode === 'countdown') {
    const ms = Math.max(0, countdownMinutes * MINUTE - elapsed)
    return { phase: 'count', ms, round: 1, finished: ms === 0, stage: ms === 0 ? 1 : 0 }
  }
  const focus = focusMinutes * MINUTE
  const cycle = focus + restMinutes * MINUTE
  const rounds = Math.floor(elapsed / cycle)
  const into = elapsed - rounds * cycle
  const resting = into >= focus
  return {
    phase: resting ? 'rest' : 'focus',
    ms: resting ? cycle - into : focus - into,
    round: rounds + 1,
    finished: false,
    stage: rounds * 2 + (resting ? 1 : 0),
  }
}

export const startClock = (state: ClockState, now: number): ClockState => ({
  ...state,
  run: {
    startedAt: now,
    accumulatedMs: state.run?.accumulatedMs ?? 0,
    pausedAt: null,
    restedMs: clockRest(state, now).total,
  },
})

export const pauseClock = (state: ClockState, now: number): ClockState => ({
  ...state,
  run: { startedAt: null, accumulatedMs: clockElapsed(state, now), pausedAt: now, restedMs: clockRest(state, now).total },
})

/** Pomodoro only: jumps to the start of the next focus or rest. */
export function skipPhase(state: ClockState, now: number): ClockState {
  if (!state.run) return state
  return {
    ...state,
    run: {
      ...state.run,
      startedAt: state.run.startedAt === null ? null : now,
      accumulatedMs: clockElapsed(state, now) + readClock(state, now).ms,
    },
  }
}

export function parseClock(value: unknown): ClockState {
  try {
    const { mode, settings: s, run } = value as ClockState
    const validRun =
      run === null ||
      (Number.isFinite(run.accumulatedMs) &&
        run.accumulatedMs >= 0 &&
        (run.startedAt === null || Number.isFinite(run.startedAt)))
    const valid =
      ['pomodoro', 'countdown', 'stopwatch'].includes(mode) &&
      [s.countdownMinutes, s.focusMinutes, s.restMinutes].every(isValidMinutes) &&
      validRun
    if (!valid) return DEFAULT_CLOCK
    return {
      mode,
      settings: { ...s, sound: s.sound !== false },
      // Timers saved before rest was counted don't have the last two.
      run: run && {
        startedAt: run.startedAt,
        accumulatedMs: run.accumulatedMs,
        pausedAt: Number.isFinite(run.pausedAt) ? run.pausedAt : null,
        restedMs: Number.isFinite(run.restedMs) ? run.restedMs : 0,
      },
    }
  } catch {
    return DEFAULT_CLOCK
  }
}
