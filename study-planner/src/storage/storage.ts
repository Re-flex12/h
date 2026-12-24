import { DEFAULT_CLOCK, parseClock, type ClockState } from '../domain/clock'
import { isTimeZone } from '../domain/timeZones'
import type { AppData } from '../domain/types'
import { parseAppData } from '../domain/validate'

// The only module that touches localStorage. The plan always lives here, so the
// app works offline and without an account. When someone is logged in,
// state/account.ts also syncs it through storage/remote.ts.

export type LoadResult =
  | { status: 'empty' }
  | { status: 'ok'; data: AppData }
  /** Saved data exists but can't be read. A copy is kept aside. */
  | { status: 'damaged' }

export interface PlanStorage {
  load(): Promise<LoadResult>
  save(data: AppData): Promise<void>
  clear(): Promise<void>
  /** Calls back when the plan changes somewhere else, such as another tab. */
  onExternalChange(callback: () => void): () => void
}

const PLAN_KEY = 'study-planner:plan'
const DAMAGED_KEY = 'study-planner:plan-damaged'
const SYNC_KEY = 'study-planner:sync'
const THEME_KEY = 'study-planner:theme'
const TIME_ZONE_KEY = 'study-planner:time-zone'
const CLOCK_KEY = 'study-planner:clock'

export const planStorage: PlanStorage = {
  async load() {
    const raw = localStorage.getItem(PLAN_KEY)
    if (raw === null) return { status: 'empty' }
    try {
      const result = parseAppData(JSON.parse(raw))
      if (result.ok) return { status: 'ok', data: result.data }
    } catch {
      // Not JSON: handled the same way as invalid data.
    }
    localStorage.setItem(DAMAGED_KEY, raw)
    return { status: 'damaged' }
  },
  async save(data) {
    localStorage.setItem(PLAN_KEY, JSON.stringify(data))
  },
  async clear() {
    for (const key of [PLAN_KEY, DAMAGED_KEY]) localStorage.removeItem(key)
  },
  onExternalChange(callback) {
    const listener = (event: StorageEvent) => {
      if (event.key === PLAN_KEY || event.key === null) callback()
    }
    window.addEventListener('storage', listener)
    return () => window.removeEventListener('storage', listener)
  },
}

/** How this browser's copy relates to the one in the account. */
export interface SyncInfo {
  userId: string
  /** The account's revision this copy is based on; 0 if never uploaded. */
  revision: number
  /** Whether there are edits the account doesn't have yet. */
  dirty: boolean
  editedAt: number
}

export function loadSyncInfo(): SyncInfo | null {
  try {
    const value = JSON.parse(localStorage.getItem(SYNC_KEY) ?? 'null') as SyncInfo | null
    return value && typeof value.userId === 'string' && Number.isInteger(value.revision) ? value : null
  } catch {
    return null
  }
}

export function saveSyncInfo(info: SyncInfo | null): void {
  try {
    if (info) localStorage.setItem(SYNC_KEY, JSON.stringify(info))
    else localStorage.removeItem(SYNC_KEY)
  } catch {
    // Without storage, the plan itself can't be saved either, and the app says so.
  }
}

// Theme is a preference of this device, not part of the plan, and is read
// synchronously so the first paint already has the right colours.

export type Theme = 'system' | 'light' | 'dark'

export function loadTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // The theme still applies until the page is closed.
  }
}

/** The time zone the student picked, or null to follow the device. */
export function loadTimeZone(): string | null {
  try {
    const value = localStorage.getItem(TIME_ZONE_KEY)
    return value && isTimeZone(value) ? value : null
  } catch {
    return null
  }
}

export function saveTimeZone(timeZone: string | null): void {
  try {
    if (timeZone) localStorage.setItem(TIME_ZONE_KEY, timeZone)
    else localStorage.removeItem(TIME_ZONE_KEY)
  } catch {
    // The choice still applies until the page is closed.
  }
}

/** The timer page belongs to this device, so it isn't part of the plan either. */
export function loadClock(): ClockState {
  try {
    return parseClock(JSON.parse(localStorage.getItem(CLOCK_KEY) ?? 'null'))
  } catch {
    return DEFAULT_CLOCK
  }
}

export function saveClock(state: ClockState): void {
  try {
    localStorage.setItem(CLOCK_KEY, JSON.stringify(state))
  } catch {
    // The timer still works until the page is closed.
  }
}

export function clearDevicePreferences(): void {
  for (const key of [THEME_KEY, CLOCK_KEY, TIME_ZONE_KEY]) localStorage.removeItem(key)
}
