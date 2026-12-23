import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { SITE_NAME } from '../config'
import { useAppState } from '../state/store'
import { SettingsDialog } from './SettingsDialog'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    className="size-6 md:hidden"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

const NAV = [
  { to: '/today', label: 'Today', icon: <path d="M4 6h16M4 12h10M4 18h6m5 0 2 2 4-5" /> },
  { to: '/planner', label: 'Planner', icon: <path d="M4 5h16v15H4zM4 10h16M9 3v4m6-4v4" /> },
  { to: '/guides', label: 'Guides', icon: <path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v14" /> },
  { to: '/about', label: 'About', icon: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-10v5m0-8.5v.5" /> },
]

const PROBLEMS = {
  'save-failed':
    "Your latest changes couldn't be saved in this browser. It may be in private mode or out of space. Export your plan from Settings so you don't lose it.",
  'load-failed': "This browser is blocking saved data, so your plan won't be kept after you close this page.",
  damaged:
    "Your saved plan couldn't be read, so this is a fresh start. If you have an exported copy, you can import it from Settings.",
}

export function Layout() {
  const { ready, problem } = useAppState()
  const { pathname } = useLocation()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  // On a new page, start at the top and let screen readers and Tab begin there too.
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <a href="#main" className="btn btn-main sr-only z-30 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-display text-lg font-bold">
            <img src="/favicon.svg" alt="" className="size-8" />
            {SITE_NAME}
          </Link>
          <div className="flex items-center gap-1">
            <nav
              aria-label="Main"
              className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:p-0"
            >
              <ul className="grid grid-cols-4 md:flex md:gap-1">
                {NAV.map(({ to, label, icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      className={({ isActive }) =>
                        `flex min-h-16 flex-col items-center justify-center text-base font-semibold md:min-h-11 md:rounded-lg md:px-3 ${
                          isActive ? 'text-ink' : 'text-soft hover:text-ink'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon>{icon}</Icon>
                          <span className={`border-b-4 md:border-t-4 md:border-t-transparent ${isActive ? 'border-b-mark' : 'border-b-transparent'}`}>
                            {label}
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <button type="button" className="btn-text" onClick={() => setSettingsOpen(true)}>
              Settings
            </button>
          </div>
        </div>
      </header>

      <main
        id="main"
        ref={main}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12"
      >
        {problem && (
          <p role="alert" className="mb-6 rounded-xl border-2 border-ink bg-card p-4">
            {PROBLEMS[problem]}
          </p>
        )}
        {ready && <Outlet />}
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-6 text-base text-soft sm:px-6">
          Free, with no account. Your plan stays in this browser.
        </p>
      </footer>
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}
