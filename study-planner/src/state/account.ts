import { useSyncExternalStore } from 'react'
import { toLocalDate } from '../domain/dates'
import { hasContent, mergePlans } from '../domain/plan'
import { emptyData } from '../domain/types'
import type { Account, RemotePlan } from '../storage/remote'
import { loadSyncInfo, saveSyncInfo, type SyncInfo } from '../storage/storage'
import { forgetLocalPlan, getData, onEdit, replaceData } from './store'

export interface AccountState {
  status: 'loading' | 'guest' | 'user'
  account: Account | null
  sync: 'saving' | 'saved' | 'offline'
  /** Set when both this browser and the account have a plan and the student must pick. */
  choice: { remote: RemotePlan | null } | null
  /** True after following a password reset link. */
  recovering: boolean
}

let state: AccountState = { status: 'loading', account: null, sync: 'saving', choice: null, recovering: false }
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined

function set(changes: Partial<AccountState>) {
  state = { ...state, ...changes }
  listeners.forEach((listener) => listener())
}

const remote = () => import('../storage/remote')

/** Call once at startup, after the local plan has loaded. */
export async function initAccount() {
  onEdit(() => {
    const info = loadSyncInfo()
    if (!info) return
    // Strictly increasing, so an edit made during an upload is never mistaken for the uploaded one.
    saveSyncInfo({ ...info, dirty: true, editedAt: Math.max(Date.now(), info.editedAt + 1) })
    syncSoon()
  })
  try {
    const { watchAccount } = await remote()
    watchAccount((account, event) => {
      const isNew = account?.id !== state.account?.id
      set({
        status: account ? 'user' : 'guest',
        account,
        ...(event === 'recovery' && { recovering: true }),
        ...(!account && { choice: null, recovering: false }),
      })
      if (account && isNew) void syncNow()
    })
  } catch {
    set({ status: 'guest' })
    return
  }
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => void syncNow())
  setInterval(() => document.visibilityState === 'visible' && void syncNow(), 60_000)
}

function syncSoon() {
  if (!state.account) return
  if (state.sync !== 'saving') set({ sync: 'saving' })
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), 1500)
}

/** Only one sync at a time, across every open tab. */
function exclusively(work: () => Promise<void>): Promise<void> {
  return navigator.locks ? navigator.locks.request('study-planner:sync', work) : work()
}

export async function syncNow(): Promise<void> {
  if (!state.account || state.choice) return
  clearTimeout(timer)
  try {
    await exclusively(syncOnce)
    if (!state.choice) set({ sync: loadSyncInfo()?.dirty ? 'saving' : 'saved' })
  } catch {
    set({ sync: 'offline' })
  }
}

async function syncOnce() {
  const { fetchPlan, savePlan } = await remote()
  for (let attempt = 0; attempt < 4; attempt++) {
    const userId = state.account?.id
    if (!userId) return
    const theirs = await fetchPlan()
    // Logged out or switched account while waiting: this answer is no longer relevant.
    if (state.account?.id !== userId) return

    let info = loadSyncInfo()
    if (info?.userId !== userId) {
      if (hasContent(getData()) && (theirs || info)) {
        set({ choice: { remote: theirs } })
        return
      }
      if (theirs) replaceData(theirs.data)
      info = link(userId, theirs, !theirs)
    } else if (!theirs) {
      info = { ...info, revision: 0, dirty: true }
    } else if (theirs.revision !== info.revision) {
      if (info.dirty) {
        const mine = getData()
        const mineIsNewer = info.editedAt >= theirs.editedAt
        const [newer, older] = mineIsNewer ? [mine, theirs.data] : [theirs.data, mine]
        replaceData(mergePlans(newer, older, toLocalDate()))
      } else {
        replaceData(theirs.data)
      }
      info = { ...info, revision: theirs.revision }
    }
    saveSyncInfo(info)
    if (!info.dirty) return

    const revision = await savePlan(getData(), info.revision, info.editedAt)
    if (state.account?.id !== userId) return
    if (revision === null) continue
    const latest = loadSyncInfo() ?? info
    const editedMeanwhile = latest.editedAt !== info.editedAt
    saveSyncInfo({ ...latest, revision, dirty: editedMeanwhile })
    if (!editedMeanwhile) return
  }
}

const link = (userId: string, theirs: RemotePlan | null, dirty: boolean): SyncInfo => ({
  userId,
  revision: theirs?.revision ?? 0,
  dirty,
  editedAt: Date.now(),
})

/** Answers "which plan do you want to keep?". */
export async function choosePlan(keep: 'account' | 'browser') {
  const { choice, account } = state
  if (!choice || !account) return
  if (keep === 'account') replaceData(choice.remote?.data ?? emptyData())
  saveSyncInfo(link(account.id, choice.remote, keep === 'browser' || !choice.remote))
  set({ choice: null })
  await syncNow()
}

/** Leaves the choice for later: logs out and keeps this browser's plan as it is. */
export async function cancelChoice() {
  await (await remote()).logOut()
}

/**
 * Logs out and removes the plan from this browser, in case it's shared.
 * Returns false, without logging out, if some changes aren't in the account yet.
 */
export async function logOut(evenIfUnsaved = false): Promise<boolean> {
  if (!evenIfUnsaved) {
    await syncNow()
    if (loadSyncInfo()?.dirty) return false
  }
  await (await remote()).logOut()
  saveSyncInfo(null)
  await forgetLocalPlan()
  return true
}

/** Deletes the account. The plan stays in this browser as an ordinary local one. */
export async function deleteAccount() {
  const api = await remote()
  await api.deleteAccount()
  saveSyncInfo(null)
  await api.logOut().catch(() => {})
}

export const finishRecovery = () => set({ recovering: false })

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const useAccount = () => useSyncExternalStore(subscribe, () => state)
