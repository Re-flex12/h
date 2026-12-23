import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ConfirmDialog, Dialog } from '../components/Dialog'
import { usePageTitle } from '../components/usePageTitle'
import { deleteAccount, logOut, syncNow, useAccount } from '../state/account'
import { FormError, PasswordField, useSubmit } from './AuthPages'

const SYNC_TEXT = {
  saving: 'Saving your latest changes…',
  saved: 'Your plan is saved to your account.',
  offline: "We can't reach your account right now. Your changes are safe in this browser and will be saved later.",
}

export function AccountPage() {
  usePageTitle('Account')
  const { status, account, sync } = useAccount()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [leaving, setLeaving] = useState<'log-out' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const change = useSubmit(async () => {
    setPasswordSaved(false)
    await (await import('../storage/remote')).changePassword(password)
    setPassword('')
    setPasswordSaved(true)
  })

  async function leave(evenIfUnsaved: boolean) {
    setBusy(true)
    setError('')
    try {
      if (await logOut(evenIfUnsaved)) void navigate('/', { replace: true })
      else setLeaving('log-out')
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  if (status === 'loading') return <p role="status">Loading your account…</p>
  if (!account) return <Navigate to="/login" replace />

  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl">Account</h1>
      <div className="card mt-6 divide-y divide-line px-5">
        <section className="py-5">
          <p className="break-words">
            Logged in as <strong>{account.email}</strong>
          </p>
          <p role="status" className="mt-1 text-soft">
            {SYNC_TEXT[sync]}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="btn" disabled={busy} onClick={() => void leave(false)}>
              {busy ? 'Logging out…' : 'Log out'}
            </button>
            {sync === 'offline' && (
              <button type="button" className="btn" onClick={() => void syncNow()}>
                Try saving again
              </button>
            )}
          </div>
          <p className="mt-3 text-base text-soft">
            Logging out removes your plan from this browser. It'll be back when you log in.
          </p>
          <FormError message={error} />
        </section>

        <section aria-labelledby="password-title" className="py-5">
          <h2 id="password-title" className="text-xl">
            Change password
          </h2>
          <form onSubmit={(e) => void change.submit(e)} className="mt-3 max-w-sm space-y-3">
            <PasswordField label="New password" isNew value={password} onChange={setPassword} />
            <FormError message={change.error} />
            <button type="submit" className="btn" disabled={change.busy}>
              {change.busy ? 'Saving…' : 'Change password'}
            </button>
            <p role="status" className="font-semibold empty:hidden">
              {passwordSaved && 'Your password has been changed.'}
            </p>
          </form>
        </section>

        <section aria-labelledby="delete-title" className="py-5">
          <h2 id="delete-title" className="text-xl">
            Delete account
          </h2>
          <p className="mt-2 text-soft">
            This removes your email and saved plan from our database. You can read how we handle your data in the{' '}
            <Link to="/privacy" className="link">
              Privacy Policy
            </Link>
            .
          </p>
          <button type="button" className="btn mt-4" onClick={() => setLeaving('delete')}>
            Delete my account
          </button>
        </section>
      </div>

      {leaving === 'log-out' && (
        <ConfirmDialog
          title="Log out without saving?"
          confirmLabel="Log out anyway"
          onConfirm={() => void leave(true)}
          onClose={() => setLeaving(null)}
        >
          Some changes haven't reached your account yet, probably because you're offline. If you log out now, you'll
          lose them.
        </ConfirmDialog>
      )}
      {leaving === 'delete' && <DeleteDialog onClose={() => setLeaving(null)} />}
    </div>
  )
}

function DeleteDialog({ onClose }: { onClose: () => void }) {
  const { busy, error, submit } = useSubmit(deleteAccount)
  return (
    <Dialog title="Delete your account?" onClose={onClose}>
      <form onSubmit={(e) => void submit(e)}>
        <p className="mt-2 text-soft">
          Your account and the plan stored in it will be deleted for good. A copy of the plan stays in this browser. To
          remove that too, use Settings, then Clear all data.
        </p>
        <FormError message={error} />
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-main" disabled={busy}>
            {busy ? 'Deleting…' : 'Delete account'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
