import { useEffect, useId, useRef, useState } from 'react'
import { usePageTitle } from '../components/usePageTitle'
import {
  clockRest,
  isValidMinutes,
  pauseClock,
  readClock,
  skipPhase,
  startClock,
  type ClockMode,
  type ClockSettings,
  type ClockState,
} from '../domain/clock'
import { formatClock } from '../domain/timer'
import { loadClock, saveClock } from '../storage/storage'

const MODES: { value: ClockMode; label: string; about: string }[] = [
  { value: 'pomodoro', label: 'Pomodoro', about: 'Switches between focus and rest until you stop it.' },
  {
    value: 'countdown',
    label: 'Countdown',
    about: 'Counts down to zero from the time you set. Pause it for a break and it times your rest.',
  },
  {
    value: 'stopwatch',
    label: 'Stopwatch',
    about: 'Counts up, so you can see how long you spend. Pause it for a break and it times your rest.',
  },
]
const PRESETS = [
  { focus: 25, rest: 5 },
  { focus: 50, rest: 10 },
  { focus: 15, rest: 3 },
]
const PHASE = { focus: 'Focus', rest: 'Rest', count: '' }

let audio: AudioContext | null = null

/** Browsers only allow sound after a click, so this is called from the Start button. */
function prepareSound() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    audio = null
  }
}

function chime() {
  if (!audio) return
  for (const [i, pitch] of [659, 880].entries()) {
    const at = audio.currentTime + i * 0.22
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = pitch
    volume.gain.setValueAtTime(0.0001, at)
    volume.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.7)
    tone.connect(volume).connect(audio.destination)
    tone.start(at)
    tone.stop(at + 0.75)
  }
}

export function TimerPage() {
  const [clock, setClock] = useState(loadClock)
  const [now, setNow] = useState(Date.now)
  const reading = readClock(clock, now)
  const running = clock.run !== null && clock.run.startedAt !== null && !reading.finished
  // Pomodoro has its own rest periods, so only the other two count pauses as rest.
  const countsRest = clock.mode !== 'pomodoro'
  const rest = clockRest(clock, now)
  const resting = countsRest && clock.run !== null && clock.run.pausedAt !== null
  const ticking = running || resting
  const lastStage = useRef(reading.stage)
  const mode = MODES.find((m) => m.value === clock.mode)!

  const update = (next: ClockState) => {
    // Restarting or changing mode isn't something ending, so it shouldn't chime.
    lastStage.current = readClock(next, Date.now()).stage
    setClock(next)
    setNow(Date.now())
    saveClock(next)
  }

  useEffect(() => {
    if (!ticking) return
    const tick = () => setNow(Date.now())
    const interval = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [ticking])

  useEffect(() => {
    if (reading.stage === lastStage.current) return
    lastStage.current = reading.stage
    if (clock.settings.sound) chime()
  }, [reading.stage, clock.settings.sound])

  const time = clock.mode === 'stopwatch' ? formatElapsed(reading.ms) : formatClock(reading.ms)
  const label = reading.finished ? "Time's up" : resting ? 'Paused' : PHASE[reading.phase]
  usePageTitle(
    clock.run
      ? reading.finished
        ? label
        : resting
          ? `Resting ${formatElapsed(rest.current)}`
          : [time, label].filter(Boolean).join(' ')
      : 'Timer',
  )

  return (
    <div className="max-w-xl">
      <h1 className="text-4xl">Timer</h1>

      <fieldset className="mt-6" disabled={clock.run !== null}>
        <legend className="sr-only">Kind of timer</legend>
        <div className="flex gap-6 border-b border-line">
          {MODES.map((m) => (
            <label
              key={m.value}
              className="-mb-px flex min-h-11 items-center border-b-2 border-transparent text-soft has-checked:border-accent has-checked:font-semibold has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent has-disabled:cursor-default"
            >
              <input
                type="radio"
                name="mode"
                className="sr-only"
                checked={clock.mode === m.value}
                onChange={() => update({ ...clock, mode: m.value })}
              />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-8">
        {/* Announced when the phase changes, but not every second. */}
        <p role="status" className="min-h-8 text-2xl">
          {clock.mode === 'pomodoro' && clock.run ? `${label}, round ${reading.round}` : label}
        </p>
        <p
          role="timer"
          aria-label={clock.mode === 'stopwatch' ? 'Time gone' : 'Time left'}
          className={`mt-1 mb-6 leading-none font-light tabular-nums ${
            time.length > 5 ? 'text-[clamp(3.5rem,19vw,7rem)]' : 'text-[clamp(5rem,28vw,8.5rem)]'
          }`}
        >
          {time}
        </p>
        {resting && (
          <div className="mb-6">
            <p id="rest-label" className="text-soft">
              Resting
            </p>
            <p role="timer" aria-labelledby="rest-label" className="text-4xl leading-tight tabular-nums">
              {formatElapsed(rest.current)}
            </p>
          </div>
        )}
        {countsRest && rest.total > rest.current && (
          <p className="mb-4 text-soft">
            Total rest: <span className="tabular-nums">{formatElapsed(rest.total)}</span>
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {!reading.finished && (
            <button
              type="button"
              className="btn btn-main min-w-28"
              onClick={() => {
                prepareSound()
                update(running ? pauseClock(clock, Date.now()) : startClock(clock, Date.now()))
              }}
            >
              {running ? 'Pause' : clock.run ? 'Resume' : 'Start'}
            </button>
          )}
          {clock.mode === 'pomodoro' && clock.run && (
            <button type="button" className="btn" onClick={() => update(skipPhase(clock, Date.now()))}>
              {reading.phase === 'focus' ? 'Skip to rest' : 'Skip to focus'}
            </button>
          )}
          {clock.run && (
            <button type="button" className="btn" onClick={() => update({ ...clock, run: null })}>
              Reset
            </button>
          )}
        </div>
      </div>

      <p className="mt-8 text-soft">
        {mode.about} {clock.run && 'Reset it to change the settings.'}
      </p>
      {!clock.run && (
        <Settings mode={clock.mode} settings={clock.settings} onChange={(settings) => update({ ...clock, settings })} />
      )}
      <label className="mt-3 flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5"
          checked={clock.settings.sound}
          onChange={(e) => update({ ...clock, settings: { ...clock.settings, sound: e.target.checked } })}
        />
        Play a sound when time's up
      </label>
      <p className="mt-6 text-base text-soft">
        This timer isn't added to your study time. To tick off a planned session, use the one on Today.
      </p>
    </div>
  )
}

/** Rounds down, unlike a countdown, and adds hours when needed. */
function formatElapsed(ms: number) {
  const seconds = Math.floor(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  return `${hours ? `${hours}:` : ''}${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}

interface SettingsProps {
  mode: ClockMode
  settings: ClockSettings
  onChange: (settings: ClockSettings) => void
}

function Settings({ mode, settings, onChange }: SettingsProps) {
  if (mode === 'stopwatch') return null
  if (mode === 'countdown') {
    return (
      <div className="mt-4">
        <Minutes
          label="Length"
          value={settings.countdownMinutes}
          onChange={(countdownMinutes) => onChange({ ...settings, countdownMinutes })}
        />
      </div>
    )
  }
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Minutes
          label="Focus time"
          value={settings.focusMinutes}
          onChange={(focusMinutes) => onChange({ ...settings, focusMinutes })}
        />
        <Minutes
          label="Rest time"
          value={settings.restMinutes}
          onChange={(restMinutes) => onChange({ ...settings, restMinutes })}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.focus}
            type="button"
            className="btn"
            aria-label={`${p.focus} / ${p.rest}: ${p.focus} minutes of focus, ${p.rest} of rest`}
            aria-pressed={settings.focusMinutes === p.focus && settings.restMinutes === p.rest}
            onClick={() => onChange({ ...settings, focusMinutes: p.focus, restMinutes: p.rest })}
          >
            {p.focus} / {p.rest}
          </button>
        ))}
      </div>
    </div>
  )
}

function Minutes({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const invalid = draft !== null && !isValidMinutes(Number(draft))
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <span className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={180}
          className="input w-24!"
          value={draft ?? value}
          aria-invalid={invalid}
          aria-describedby={`${id}-unit`}
          onChange={(e) => {
            setDraft(e.target.value)
            if (isValidMinutes(Number(e.target.value))) onChange(Number(e.target.value))
          }}
          onBlur={() => setDraft(null)}
        />
        <span id={`${id}-unit`}>{invalid ? 'Choose 1 to 180' : 'minutes'}</span>
      </span>
    </div>
  )
}
