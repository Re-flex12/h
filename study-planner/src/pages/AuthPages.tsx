import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'
import { finishRecovery, useAccount } from '../state/account'

const remote = () => import('../storage/remote')

/** Handles the waiting, error and double-submit parts every account form shares. */
export function useSubmit(work: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }
  return { busy, error, submit }
}

export const FormError = ({ message }: { message: string }) => (
  <p role="alert" className="font-semibold empty:hidden">
    {message}
  </p>
)

function AuthPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  usePageTitle(title)
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-4xl">{title}</h1>
      {intro && <p className="mt-2 text-soft">{intro}</p>}
      <div className="card mt-6 p-5 sm:p-6">{children}</div>
    </div>
  )
}

function EmailField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="label">
        Email
      </label>
      <input
        id={id}
        type="email"
        required
        autoComplete="email"
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export function PasswordField({
  label = 'Password',
  isNew,
  value,
  onChange,
}: {
  label?: string
  isNew?: boolean
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required
          minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          className="input"
          value={value}
          aria-describedby={isNew ? `${id}-hint` : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" className="btn-text" aria-pressed={visible} onClick={() => setVisible(!visible)}>
          Show<span className="sr-only"> password</span>
        </button>
      </div>
      {isNew && (
        <p id={`${id}-hint`} className="mt-1 text-base text-soft">
          At least 8 characters.
        </p>
      )}
    </div>
  )
}

function Checkbox({ children }: { children: ReactNode }) {
  return (
    <label className="flex items-start gap-3 py-1">
      <input type="checkbox" required className="mt-1 size-5 shrink-0 accent-ink" />
      <span>{children}</span>
    </label>
  )
}

/** Shown in place of a form once there's nothing left to do but check email. */
function Sent({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <div ref={ref} tabIndex={-1} role="status">
      {children}
    </div>
  )
}

export function SignUpPage() {
  const { status } = useAccount()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, submit } = useSubmit(async () => {
    const { confirmEmail } = await (await remote()).signUp(email.trim(), password)
    if (confirmEmail) setSent(true)
  })
  if (status === 'user') return <Navigate to="/dashboard" replace />

  return (
    <AuthPage title="Create an account" intro="Keep your plan safe and use it on any device. It's free.">
      {sent ? (
        <Sent>
          <h2 className="text-2xl">Check your email</h2>
          <p className="mt-2">
            We've sent a link to {email}. Open it to finish creating your account. If it isn't there in a few minutes,
            look in your spam folder.
          </p>
        </Sent>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <EmailField value={email} onChange={setEmail} />
          <PasswordField isNew value={password} onChange={setPassword} />
          <div>
            <Checkbox>
              I agree to the{' '}
              <Link to="/terms" target="_blank" className="link">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" target="_blank" className="link">
                Privacy Policy
              </Link>{' '}
              (they open in a new tab)
            </Checkbox>
            <Checkbox>I'm 13 or older, and if I'm under 18 a parent or guardian is happy for me to sign up</Checkbox>
          </div>
          <FormError message={error} />
          <button type="submit" className="btn btn-main w-full" disabled={busy}>
            {busy ? 'Creating your account…' : 'Create account'}
          </button>
          <p>
            Already have one?{' '}
            <Link to="/login" className="link">
              Log in
            </Link>
          </p>
        </form>
      )}
    </AuthPage>
  )
}

export function LogInPage() {
  const { status } = useAccount()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, submit } = useSubmit(async () => (await remote()).logIn(email.trim(), password))
  if (status === 'user') return <Navigate to="/dashboard" replace />

  return (
    <AuthPage title="Log in">
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField value={password} onChange={setPassword} />
        <FormError message={error} />
        <button type="submit" className="btn btn-main w-full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <p>
          <Link to="/forgot-password" className="link">
            Forgot your password?
          </Link>
        </p>
        <p>
          New here?{' '}
          <Link to="/signup" className="link">
            Create an account
          </Link>
        </p>
      </form>
    </AuthPage>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, submit } = useSubmit(async () => {
    await (await remote()).sendPasswordReset(email.trim())
    setSent(true)
  })
  return (
    <AuthPage title="Reset your password">
      {sent ? (
        <Sent>
          <h2 className="text-2xl">Check your email</h2>
          <p className="mt-2">If there's an account for {email}, a link to choose a new password is on its way.</p>
        </Sent>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <p>Enter your email and we'll send you a link to choose a new one.</p>
          <EmailField value={email} onChange={setEmail} />
          <FormError message={error} />
          <button type="submit" className="btn btn-main w-full" disabled={busy}>
            {busy ? 'Sending…' : 'Send the link'}
          </button>
        </form>
      )}
    </AuthPage>
  )
}

/** Where the emailed reset link lands. Opening it logs the student in, so only the new password is needed. */
export function ResetPasswordPage() {
  const { status } = useAccount()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const { busy, error, submit } = useSubmit(async () => {
    await (await remote()).changePassword(password)
    finishRecovery()
    void navigate('/dashboard', { replace: true })
  })
  return (
    <AuthPage title="Choose a new password">
      {status === 'loading' ? (
        <p role="status">Checking your link…</p>
      ) : status === 'guest' ? (
        <>
          <p>This link has expired or has already been used.</p>
          <Link to="/forgot-password" className="btn btn-main mt-4">
            Send a new link
          </Link>
        </>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <PasswordField label="New password" isNew value={password} onChange={setPassword} />
          <FormError message={error} />
          <button type="submit" className="btn btn-main w-full" disabled={busy}>
            {busy ? 'Saving…' : 'Save password'}
          </button>
        </form>
      )}
    </AuthPage>
  )
}
