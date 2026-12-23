import { useId, useState } from 'react'
import { replan } from '../domain/plan'
import { MAX_DAY_MINUTES, type Availability } from '../domain/types'
import { updateData, useAppState } from '../state/store'
import { plural } from './format'

const WEEK = [
  { day: 1, name: 'Monday' },
  { day: 2, name: 'Tuesday' },
  { day: 3, name: 'Wednesday' },
  { day: 4, name: 'Thursday' },
  { day: 5, name: 'Friday' },
  { day: 6, name: 'Saturday' },
  { day: 0, name: 'Sunday' },
]
const LENGTHS = [15, 20, 25, 30, 40, 45, 50, 60]

function describe(minutes: number, sessionMinutes: number) {
  if (minutes === 0) return 'Day off'
  const sessions = Math.floor(minutes / sessionMinutes)
  return sessions === 0 ? 'Too short for a session' : `Up to ${plural(sessions, 'session')}`
}

function DayRow({ day, name }: { day: number; name: string }) {
  const { data } = useAppState()
  const id = useId()
  const saved = data.availability[day]!
  // Holds what is being typed, so the field can be empty for a moment.
  const [draft, setDraft] = useState<string | null>(null)

  function change(text: string) {
    setDraft(text)
    const minutes = Number(text)
    if (text === '' || !Number.isInteger(minutes) || minutes < 0 || minutes > MAX_DAY_MINUTES) return
    updateData((d, today) =>
      replan({ ...d, availability: d.availability.map((m, i) => (i === day ? minutes : m)) as Availability }, today),
    )
  }

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 py-2 sm:grid-cols-[7rem_auto_1fr]">
      <label htmlFor={id} className="font-semibold">
        {name}
      </label>
      <span className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_DAY_MINUTES}
          step={5}
          className="input w-20!"
          value={draft ?? saved}
          aria-describedby={`${id}-hint`}
          onChange={(e) => change(e.target.value)}
          onBlur={() => setDraft(null)}
        />
        <span aria-hidden="true">min</span>
      </span>
      <span id={`${id}-hint`} className="text-base text-soft">
        {draft !== null && Number(draft) > MAX_DAY_MINUTES
          ? `The most you can set is ${MAX_DAY_MINUTES} minutes`
          : describe(saved, data.sessionMinutes)}
      </span>
    </li>
  )
}

export function StudyTime() {
  const { data } = useAppState()
  const id = useId()
  return (
    <div className="card p-4 sm:p-5">
      <p className="text-soft">Minutes you can study on each day. Use 0 for a day off.</p>
      <ul className="mt-2 divide-y divide-line">
        {WEEK.map((d) => (
          <DayRow key={d.day} {...d} />
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-4 sm:justify-start">
        <label htmlFor={id} className="font-semibold">
          Session length
        </label>
        <select
          id={id}
          className="input w-auto!"
          value={data.sessionMinutes}
          onChange={(e) => {
            const sessionMinutes = Number(e.target.value)
            updateData((d, today) => replan({ ...d, sessionMinutes }, today))
          }}
        >
          {[...new Set([...LENGTHS, data.sessionMinutes])]
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
        </select>
      </div>
    </div>
  )
}
