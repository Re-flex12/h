import { parseAppData } from '../domain/validate'
import type { AppData } from '../domain/types'

// The only module that touches localStorage. To move to a database, write
// another PlanStorage and swap the `planStorage` export: the plan calls are
// already asynchronous, so nothing else needs to change.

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
const THEME_KEY = 'study-planner:theme'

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
    for (const key of [PLAN_KEY, DAMAGED_KEY, THEME_KEY]) localStorage.removeItem(key)
  },
  onExternalChange(callback) {
    const listener = (event: StorageEvent) => {
      if (event.key === PLAN_KEY || event.key === null) callback()
    }
    window.addEventListener('storage', listener)
    return () => window.removeEventListener('storage', listener)
  },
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
