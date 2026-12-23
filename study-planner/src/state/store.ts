import { useSyncExternalStore } from 'react'
import { toLocalDate } from '../domain/dates'
import { rollForward, type RollForward } from '../domain/plan'
import { emptyData, type AppData, type LocalDate } from '../domain/types'
import { planStorage } from '../storage/storage'

export interface AppState {
  ready: boolean
  data: AppData
  today: LocalDate
  /** What happened to sessions from earlier days, until dismissed. */
  rolled: Omit<RollForward, 'data'> | null
  problem: 'save-failed' | 'load-failed' | 'damaged' | null
}

let state: AppState = {
  ready: false,
  data: emptyData(),
  today: toLocalDate(),
  rolled: null,
  problem: null,
}
const listeners = new Set<() => void>()

function set(changes: Partial<AppState>) {
  state = { ...state, ...changes }
  listeners.forEach((listener) => listener())
}

function persist(work: Promise<void>) {
  work.then(
    () => state.problem === 'save-failed' && set({ problem: null }),
    () => set({ problem: 'save-failed' }),
  )
}

/** Shows `data` as of the current day, moving missed sessions forward first. */
function adopt(data: AppData) {
  const today = toLocalDate()
  const { data: next, ...rolled } = rollForward(data, today)
  if (next === data) {
    set({ ready: true, data, today })
  } else {
    set({ ready: true, data: next, today, rolled })
    persist(planStorage.save(next))
  }
}

async function load() {
  try {
    const result = await planStorage.load()
    if (result.status === 'damaged') set({ problem: 'damaged' })
    adopt(result.status === 'ok' ? result.data : emptyData())
  } catch {
    set({ ready: true, problem: 'load-failed' })
  }
}

function checkDate() {
  if (state.ready && toLocalDate() !== state.today) adopt(state.data)
}

/** Loads the plan and keeps it current. Call once at startup. */
export function initStore() {
  void load()
  planStorage.onExternalChange(() => void load())
  document.addEventListener('visibilitychange', checkDate)
  window.addEventListener('focus', checkDate)
  setInterval(checkDate, 30_000)
}

export function updateData(change: (data: AppData, today: LocalDate) => AppData) {
  checkDate()
  const data = change(state.data, state.today)
  set({ data })
  persist(planStorage.save(data))
}

export async function clearAllData() {
  set({ data: emptyData(), rolled: null, problem: null })
  try {
    await planStorage.clear()
  } catch {
    set({ problem: 'save-failed' })
  }
}

export const dismissRolled = () => set({ rolled: null })

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useAppState = () => useSyncExternalStore(subscribe, () => state)
