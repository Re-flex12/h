import { createClient, type AuthError } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL, TERMS_VERSION } from '../config'
import type { AppData } from '../domain/types'
import { parseAppData } from '../domain/validate'

// Everything that talks to Supabase. Loaded on demand, so the planner itself
// starts without waiting for it.

const client = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storageKey: 'study-planner:session' },
})

export interface Account {
  id: string
  email: string
  termsVersion: string
}

export type AuthEvent = 'recovery' | 'other'

const pageUrl = (path: string) => `${window.location.origin}${path}`

export function watchAccount(callback: (account: Account | null, event: AuthEvent) => void) {
  client.auth.onAuthStateChange((event, session) => {
    const user = session?.user
    const account = user
      ? { id: user.id, email: user.email ?? '', termsVersion: String(user.user_metadata.terms_version ?? '') }
      : null
    // Supabase must not be called from inside this callback, so step out of it first.
    setTimeout(() => callback(account, event === 'PASSWORD_RECOVERY' ? 'recovery' : 'other'))
  })
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Check them and try again.",
  user_already_exists: 'There is already an account with that email. Log in instead.',
  email_exists: 'There is already an account with that email. Log in instead.',
  email_not_confirmed: 'Confirm your email first. Look for the link we sent you, and check your spam folder.',
  email_address_invalid: "That email address can't be used. Check it for typos.",
  email_address_not_authorized: "We can't send email to that address yet. Contact us and we'll help.",
  weak_password: 'Choose a stronger password, with at least 8 characters.',
  same_password: "That's already your password. Choose a different one.",
  over_email_send_rate_limit: 'Too many emails have been sent just now. Try again in an hour.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  signup_disabled: 'New accounts are switched off at the moment.',
}

function check(error: AuthError | null) {
  if (!error) return
  const offline = error.name === 'AuthRetryableFetchError'
  throw new Error(
    offline
      ? "We couldn't reach the account service. Check your connection and try again."
      : (MESSAGES[error.code ?? ''] ?? 'Something went wrong. Please try again in a moment.'),
  )
}

/** Returns whether the new account still needs its email confirmed. */
export async function signUp(email: string, password: string): Promise<{ confirmEmail: boolean }> {
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { terms_version: TERMS_VERSION }, emailRedirectTo: pageUrl('/account') },
  })
  check(error)
  return { confirmEmail: data.session === null }
}

export async function logIn(email: string, password: string) {
  check((await client.auth.signInWithPassword({ email, password })).error)
}

export async function logOut() {
  check((await client.auth.signOut({ scope: 'local' })).error)
}

export async function sendPasswordReset(email: string) {
  check((await client.auth.resetPasswordForEmail(email, { redirectTo: pageUrl('/reset-password') })).error)
}

export async function changePassword(password: string) {
  check((await client.auth.updateUser({ password })).error)
}

export async function acceptTerms() {
  check((await client.auth.updateUser({ data: { terms_version: TERMS_VERSION } })).error)
}

export async function deleteAccount() {
  const { error } = await client.rpc('delete_user')
  if (error) throw new Error("Your account couldn't be deleted. Check your connection and try again.")
}

export interface RemotePlan {
  data: AppData
  revision: number
  editedAt: number
}

export async function fetchPlan(): Promise<RemotePlan | null> {
  const { data: row, error } = await client.from('plans').select('data, revision, edited_at').maybeSingle()
  if (error) throw error
  if (!row) return null
  const parsed = parseAppData(row.data)
  // Never overwrite a plan this version can't read.
  if (!parsed.ok) throw new Error(`Unreadable plan: ${parsed.error}`)
  return { data: parsed.data, revision: row.revision as number, editedAt: Date.parse(row.edited_at as string) }
}

/** Returns the new revision, or null if another device saved first. */
export async function savePlan(plan: AppData, baseRevision: number, editedAt: number): Promise<number | null> {
  const { data, error } = await client.rpc('save_plan', {
    plan,
    base_revision: baseRevision,
    edited: new Date(editedAt).toISOString(),
  })
  if (error) throw error
  return data as number | null
}
