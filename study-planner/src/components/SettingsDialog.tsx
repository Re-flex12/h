import { useRef, useState } from 'react'
import { hasContent, replan } from '../domain/plan'
import { cityOf, deviceTimeZone, listTimeZones } from '../domain/timeZones'
import type { AppData } from '../domain/types'
import { parseAppData } from '../domain/validate'
import { useAccount } from '../state/account'
import { applyTheme } from '../state/theme'
import { clearAllData, setTimeZone, updateData, useAppState } from '../state/store'
import { loadTheme, saveTheme, type Theme } from '../storage/storage'
import { ConfirmDialog, Dialog } from './Dialog'
import { plural } from './format'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Match device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

function downloadPlan(data: AppData, today: string) {
  const file = new Blob([JSON.stringify({ ...data, timer: null }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `study-plan-${today}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { data, today, timeZone } = useAppState()
  const [zones] = useState(() => listTimeZones(new Date(), timeZone))
  const loggedIn = useAccount().status === 'user'
  const [theme, setTheme] = useState(loadTheme)
  const [message, setMessage] = useState('')
  const [imported, setImported] = useState<AppData | null>(null)
  const [clearing, setClearing] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  async function readFile(file: File) {
    let value: unknown
    try {
      value = JSON.parse(await file.text())
    } catch {
      setMessage("That file isn't JSON. Choose a file you exported from here. Your plan hasn't changed.")
      return
    }
    const result = parseAppData(value)
    if (!result.ok) {
      setMessage(`That file can't be used: there's a problem with ${result.error}. Your plan hasn't changed.`)
    } else if (hasContent(data)) {
      setImported(result.data)
    } else {
      applyImport(result.data)
    }
  }

  const where = loggedIn ? 'this browser and your account' : 'this browser'

  function applyImport(next: AppData) {
    updateData((_, day) => replan({ ...next, timer: null }, day))
    setMessage(`Imported a plan with ${plural(next.subjects.length, 'subject')}.`)
  }

  return (
    <Dialog title="Settings" onClose={onClose}>
      <fieldset className="mt-5">
        <legend className="label">Appearance</legend>
        <div className="flex flex-wrap gap-x-5">
          {THEMES.map(({ value, label }) => (
            <label key={value} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="theme"
                className="size-5 accent-ink"
                checked={theme === value}
                onChange={() => {
                  setTheme(value)
                  saveTheme(value)
                  applyTheme(value)
                }}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="time-zone" className="label">
          Time zone
        </label>
        <select
          id="time-zone"
          className="input"
          value={timeZone ?? ''}
          aria-describedby="time-zone-hint"
          onChange={(event) => setTimeZone(event.target.value || null)}
        >
          <option value="">Match device ({cityOf(deviceTimeZone())})</option>
          {zones.map(({ region, options }) => (
            <optgroup key={region} label={region}>
              {options.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p id="time-zone-hint" className="mt-1 text-base text-soft">
          Sets the dashboard clock and when your day starts and ends, on this device.
        </p>
      </div>

      <h3 className="mt-6 text-lg">Your data</h3>
      <p className="mt-1 text-soft">
        {loggedIn
          ? 'Your plan is saved to your account and to this browser. You can also export your own copy.'
          : 'Your plan is saved only in this browser. Create an account or export a copy to use it on another device.'}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          className="btn"
          onClick={() => {
            downloadPlan(data, today)
            setMessage('Your plan has been exported.')
          }}
        >
          Export plan
        </button>
        <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
          Import plan
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="Plan file to import"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void readFile(file)
          }}
        />
      </div>
      <p role="status" className="mt-3 font-semibold empty:hidden">
        {message}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <button type="button" className="btn-text -ml-2" onClick={() => setClearing(true)}>
          Clear all data
        </button>
        <button type="button" className="btn btn-main" onClick={onClose}>
          Done
        </button>
      </div>

      {imported && (
        <ConfirmDialog
          title="Replace your current plan?"
          confirmLabel="Replace plan"
          onConfirm={() => applyImport(imported)}
          onClose={() => setImported(null)}
        >
          The imported file has {plural(imported.subjects.length, 'subject')}. It will replace everything saved in{' '}
          {where}, including your study history.
        </ConfirmDialog>
      )}
      {clearing && (
        <ConfirmDialog
          title="Clear all data?"
          confirmLabel="Clear everything"
          onConfirm={() => {
            void clearAllData()
            setTheme('system')
            applyTheme('system')
            setMessage('All data has been cleared.')
          }}
          onClose={() => setClearing(false)}
        >
          This removes your subjects, schedule, to-dos, homework, study history and settings from {where}. It can't be undone,
          so export a copy first if you might want it back.
        </ConfirmDialog>
      )}
    </Dialog>
  )
}
