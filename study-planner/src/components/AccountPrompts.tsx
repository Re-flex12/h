import { useState } from 'react'
import { useLocation, Link } from 'react-router'
import { TERMS_VERSION } from '../config'
import { hasContent } from '../domain/plan'
import { cancelChoice, choosePlan, useAccount } from '../state/account'
import { useAppState } from '../state/store'
import { Dialog } from './Dialog'
import { plural } from './format'

/** The two things that need an answer after logging in: which plan to keep, and any updated Terms. */
export function AccountPrompts() {
  const { choice, account, recovering } = useAccount()
  const { pathname } = useLocation()
  const reading = pathname === '/terms' || pathname === '/privacy'

  if (!account || recovering || reading) return null
  if (account.termsVersion !== TERMS_VERSION) return <TermsPrompt />
  return choice ? <ChoicePrompt /> : null
}

function ChoicePrompt() {
  const { choice } = useAccount()
  const { data } = useAppState()
  const [busy, setBusy] = useState(false)
  const theirs = choice?.remote?.data
  const describe = (plan: typeof data | undefined) =>
    plan && hasContent(plan)
      ? `${plural(plan.subjects.length, 'subject')}, ${plural(plan.todos.length, 'to-do')}`
      : 'Empty'
  const run = (work: () => Promise<void>) => {
    setBusy(true)
    void work().finally(() => setBusy(false))
  }

  return (
    <Dialog title="Which plan do you want to keep?">
      <p className="mt-2 text-soft">
        This browser already has a plan, and so may your account. The one you pick replaces the other.
      </p>
      <div className="mt-5 grid gap-3">
        <button
          type="button"
          className="btn flex-col gap-0! py-3"
          disabled={busy}
          onClick={() => run(() => choosePlan('account'))}
        >
          Keep the plan in my account
          <span className="text-base font-normal text-soft">{describe(theirs)}</span>
        </button>
        <button
          type="button"
          className="btn flex-col gap-0! py-3"
          disabled={busy}
          onClick={() => run(() => choosePlan('browser'))}
        >
          Keep the plan in this browser
          <span className="text-base font-normal text-soft">{describe(data)}</span>
        </button>
      </div>
      <button type="button" className="btn-text mt-3 -ml-2" disabled={busy} onClick={() => run(cancelChoice)}>
        Log out and change nothing
      </button>
    </Dialog>
  )
}

function TermsPrompt() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (action: 'acceptTerms' | 'logOut') => {
    setBusy(true)
    try {
      await (await import('../storage/remote'))[action]()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <Dialog title="Our terms have changed">
      <p className="mt-2">
        Please read the updated{' '}
        <Link to="/terms" className="link">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="link">
          Privacy Policy
        </Link>
        . You need to accept them to keep using your account.
      </p>
      {error && (
        <p role="alert" className="mt-3 font-semibold">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn" disabled={busy} onClick={() => void run('logOut')}>
          Log out
        </button>
        <button type="button" className="btn btn-main" disabled={busy} onClick={() => void run('acceptTerms')}>
          Accept and continue
        </button>
      </div>
    </Dialog>
  )
}
