import { useSyncExternalStore } from 'react'
import { toLocalDate } from '../domain/dates'
import { rollForward, type RollForward } from '../domain/plan'
import { emptyData, type AppData, type LocalDate } from '../domain/types'
import {
  clearDevicePreferences,
  loadSyncInfo,
  loadTimeZone,
  planStorage,
  saveSyncInfo,
  saveTimeZone,
} from '../storage/storage'

export interface AppState {
  ready: boolean
  data: AppData
  today: LocalDate
  /** The time zone the student picked, or null to follow the device. */
  timeZone: string | null
  /** What happened to sessions from earlier days, until dismissed. */
  rolled: Omit<RollForward, 'data'> | null
  problem: 'save-failed' | 'load-failed' | 'damaged' | null
}

const savedTimeZone = loadTimeZone()

let state: AppState = {
  ready: false,
  data: emptyData(),
  today: toLocalDate(new Date(), savedTimeZone),
  timeZone: savedTimeZone,
  rolled: null,
  problem: null,
}
const listeners = new Set<() => void>()
let afterEdit: () => void = () => {}

/** The calendar day of a moment (defaults to now), where the student is. */
export const localDate = (moment = new Date()) => toLocalDate(moment, state.timeZone)

export function setTimeZone(timeZone: string | null) {
  set({ timeZone })
  saveTimeZone(timeZone)
  checkDate()
}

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
function adopt(data: AppData, alwaysSave = false) {
  const today = localDate()
  const { data: next, ...rolled } = rollForward(data, today)
  const changed = next !== data
  set({ ready: true, data: next, today, ...(changed && { rolled }) })
  if (changed || alwaysSave) persist(planStorage.save(next))
}

async function load(isFirst = false) {
  try {
    const result = await planStorage.load()
    if (result.status === 'damaged') set({ problem: 'damaged' })
    // This browser lost its copy, so treat it as new and download the account's plan again.
    if (isFirst && result.status !== 'ok') saveSyncInfo(null)
    adopt(result.status === 'ok' ? result.data : emptyData())
  } catch {
    set({ ready: true, problem: 'load-failed' })
  }
}

function checkDate() {
  if (state.ready && localDate() !== state.today) adopt(state.data)
}

/** Loads the plan and keeps it current. Call once at startup. */
export function initStore() {
  const loaded = load(true)
  planStorage.onExternalChange(() => void load())
  document.addEventListener('visibilitychange', checkDate)
  window.addEventListener('focus', checkDate)
  setInterval(checkDate, 30_000)
  return loaded
}

export const getData = () => state.data

/** Runs after every change the student makes, but not when a copy arrives from the account. */
export function onEdit(callback: () => void) {
  afterEdit = callback
}

/** Swaps in a copy from the account. */
export const replaceData = (data: AppData) => adopt(data, true)

export function updateData(change: (data: AppData, today: LocalDate) => AppData) {
  checkDate()
  const data = change(state.data, state.today)
  set({ data })
  persist(planStorage.save(data))
  afterEdit()
}

/** Empties this browser's copy without touching the account. */
export async function forgetLocalPlan() {
  set({ data: emptyData(), rolled: null, problem: null })
  await planStorage.clear()
}

/** Clears everything. For someone logged in, the empty plan then syncs to their account. */
export async function clearAllData() {
  try {
    await forgetLocalPlan()
    clearDevicePreferences()
    setTimeZone(null)
    // Logged in: keep an empty plan on record, so that is what gets synced.
    if (loadSyncInfo()) await planStorage.save(state.data)
    afterEdit()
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
