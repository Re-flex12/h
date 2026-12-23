import { useEffect, useId, useRef, useState } from 'react'
import { SITE_NAME } from '../config'
import { toLocalDate } from '../domain/dates'
import {
  elapsedMs,
  formatClock,
  isFinished,
  pauseTimer,
  remainingMs,
  resumeTimer,
  startTimer,
  studiedAt,
} from '../domain/timer'
import type { Outcome, PlannedSession, Subject, TimerState, Topic } from '../domain/types'
import { updateData } from '../state/store'
import { SubjectName } from './SubjectName'

const OUTCOMES: { value: Outcome; label: string; detail: string }[] = [
  { value: 'got-it', label: 'Got it', detail: 'Tick this session off' },
  { value: 'more-practice', label: 'Need more practice', detail: 'Tick it off and add one more' },
  { value: 'unfinished', label: "Didn't finish", detail: 'Give it another day' },
]

/** Re-renders while the timer runs. The time shown always comes from the clock, not from these ticks. */
function useNow(running: boolean) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    setNow(Date.now())
    if (!running) return
    const tick = () => setNow(Date.now())
    const interval = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])
  return now
}

export interface SessionResult {
  outcome: Outcome
  minutes: number
  date: string
}

interface Props {
  session: PlannedSession
  subject: Subject
  topic: Topic
  timer: TimerState | null
  onFinish: (result: SessionResult) => void
}

export function FocusPanel({ session, subject, topic, timer, onFinish }: Props) {
  const running = timer !== null && timer.startedAt !== null
  const now = useNow(running)
  const [length, setLength] = useState(session.minutes)
  const [reviewing, setReviewing] = useState(false)
  const lengthId = useId()
  const timeUp = timer !== null && isFinished(timer, now)
  const showReview = reviewing || timeUp
  const left = timer ? remainingMs(timer, now) : length * 60_000
  const elapsed = timer ? elapsedMs(timer, now) : 0
  const validLength = Number.isInteger(length) && length >= 1 && length <= 180

  // The tab title doubles as a display while the student is in another tab.
  const clock = formatClock(left)
  useEffect(() => {
    document.title = timeUp
      ? `Time's up · ${topic.name}`
      : running
        ? `${clock} · ${topic.name}`
        : `Today · ${SITE_NAME}`
  }, [clock, running, timeUp, topic.name])

  const setTimer = (change: (timer: TimerState) => TimerState | null) =>
    updateData((d) => (d.timer ? { ...d, timer: change(d.timer) } : d))

  function start() {
    if (!validLength) return
    updateData((d) => ({ ...d, timer: startTimer(session, length, Date.now()) }))
  }

  return (
    <section aria-labelledby="focus-title" className="rounded-xl border-2 border-ink bg-card p-5 sm:p-8">
      <SubjectName name={subject.name} colour={subject.colour} className="text-soft" />
      <h2 id="focus-title" className="mt-1 text-3xl break-words">
        {topic.name}
      </h2>

      {showReview ? (
        <Review
          timeUp={timeUp}
          initialMinutes={timer ? Math.round(elapsed / 60_000) : session.minutes}
          onBack={timeUp ? undefined : () => setReviewing(false)}
          onFinish={(outcome, minutes) =>
            onFinish({ outcome, minutes, date: toLocalDate(new Date(timer ? studiedAt(timer, Date.now()) : Date.now())) })
          }
        />
      ) : (
        <>
          <p
            role="timer"
            aria-label="Time left"
            className="my-4 font-display text-[clamp(4.5rem,26vw,8rem)] leading-none font-extrabold tabular-nums"
          >
            {validLength || timer ? clock : '--:--'}
          </p>

          {!timer && (
            <div className="mb-5">
              <label htmlFor={lengthId} className="label">
                Timer length in minutes
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn w-14"
                  aria-label="5 minutes less"
                  disabled={length <= 5}
                  onClick={() => setLength(Math.max(5, length - 5))}
                >
                  −5
                </button>
                <input
                  id={lengthId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={180}
                  className="input w-20! text-center"
                  value={length || ''}
                  aria-invalid={!validLength}
                  aria-describedby={validLength ? undefined : `${lengthId}-error`}
                  onChange={(e) => setLength(Number(e.target.value))}
                />
                <button
                  type="button"
                  className="btn w-14"
                  aria-label="5 minutes more"
                  disabled={length >= 180}
                  onClick={() => setLength(Math.min(180, length + 5))}
                >
                  +5
                </button>
              </div>
              {!validLength && (
                <p id={`${lengthId}-error`} className="mt-1 text-base font-semibold">
                  Choose a whole number from 1 to 180.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {/* One button that changes label, so keyboard focus stays put. */}
            <button
              type="button"
              className="btn btn-main min-w-32 text-lg"
              disabled={!timer && !validLength}
              onClick={() => {
                if (!timer) start()
                else setTimer((t) => (t.startedAt === null ? resumeTimer(t, Date.now()) : pauseTimer(t, Date.now())))
              }}
            >
              {running ? 'Pause' : timer ? 'Resume' : 'Start'}
            </button>
            {timer && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setLength(timer.durationMs / 60_000)
                  setTimer(() => null)
                }}
              >
                Reset
              </button>
            )}
            <button
              type="button"
              className="btn-text"
              onClick={() => {
                setTimer((t) => pauseTimer(t, Date.now()))
                setReviewing(true)
              }}
            >
              {timer ? 'Finish now' : 'I did this without the timer'}
            </button>
          </div>
        </>
      )}
    </section>
  )
}

interface ReviewProps {
  timeUp: boolean
  initialMinutes: number
  onBack?: () => void
  onFinish: (outcome: Outcome, minutes: number) => void
}

function Review({ timeUp, initialMinutes, onBack, onFinish }: ReviewProps) {
  const id = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const [minutes, setMinutes] = useState(String(initialMinutes))
  const value = Number(minutes)
  const valid = minutes !== '' && Number.isInteger(value) && value >= 0 && value <= 600

  useEffect(() => heading.current?.focus(), [])

  return (
    <div className="mt-5">
      <h3 ref={heading} tabIndex={-1} className="text-2xl">
        {timeUp ? "Time's up. " : ''}How did it go?
      </h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {OUTCOMES.map((o) => (
          <button
            key={o.value}
            type="button"
            className="btn flex-col items-start gap-0! py-3 text-left"
            disabled={!valid}
            onClick={() => onFinish(o.value, value)}
          >
            <span className="text-lg">{o.label}</span>
            <span className="text-base font-normal text-soft">{o.detail}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <label htmlFor={id} className="label">
            Minutes studied
          </label>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={0}
            max={600}
            className="input w-24!"
            value={minutes}
            aria-invalid={!valid}
            aria-describedby={valid ? undefined : `${id}-error`}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </div>
        {onBack && (
          <button type="button" className="btn-text" onClick={onBack}>
            Back to the timer
          </button>
        )}
      </div>
      {!valid && (
        <p id={`${id}-error`} className="mt-1 text-base font-semibold">
          Enter a whole number from 0 to 600.
        </p>
      )}
    </div>
  )
}
