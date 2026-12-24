import { Link, Navigate } from 'react-router'
import { SubjectName } from '../components/SubjectName'
import { usePageTitle } from '../components/usePageTitle'
import { hasContent } from '../domain/plan'
import type { Colour } from '../domain/types'
import { useAccount } from '../state/account'
import { useAppState } from '../state/store'

const STEPS = [
  {
    title: 'Add your exams',
    text: 'List the topics for each one and mark them weak, okay or strong. Weak ones get more time.',
  },
  { title: 'Say when you can study', text: 'Be realistic. Days off are fine.' },
  {
    title: "Do today's list",
    text: "It's usually two or three short sessions. If you miss one, it moves to another day.",
  },
]

const EXAMPLE: { colour: Colour; subject: string; topic: string }[] = [
  { colour: 'green', subject: 'Biology', topic: 'Cell division' },
  { colour: 'blue', subject: 'Maths', topic: 'Quadratic equations' },
  { colour: 'orange', subject: 'History', topic: 'The Cold War' },
]

export function HomePage() {
  usePageTitle()
  const { data } = useAppState()
  const { status } = useAccount()
  // Anyone already using the planner goes straight to their dashboard.
  if (hasContent(data) || status === 'user') return <Navigate to="/dashboard" replace />

  return (
    <div className="grid gap-14 lg:grid-cols-[1.5fr_1fr] lg:gap-20 lg:pt-6">
      <div className="max-w-xl">
        <h1 className="text-[2.25rem] leading-tight sm:text-[2.75rem]">Know exactly what to study today</h1>
        <p className="mt-4 text-xl text-soft">
          Put in your exams, what you need to cover and how much time you've got. You'll get a short list to work
          through each day.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/planner" className="btn btn-main px-5">
            Plan my studying
          </Link>
          <Link to="/signup" className="btn-text">
            Create an account
          </Link>
        </div>
        <p className="mt-2 text-base text-soft">You don't need an account to start.</p>

        <h2 className="mt-14 text-2xl">How it works</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-5 marker:text-soft">
          {STEPS.map((step) => (
            <li key={step.title} className="pl-1">
              <h3 className="text-lg">{step.title}</h3>
              <p className="text-soft">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <figure className="max-w-sm lg:pt-3">
        <figcaption className="border-b border-line pb-2 text-soft">What a Tuesday might look like</figcaption>
        <ul>
          {EXAMPLE.map((s) => (
            <li key={s.subject} className="flex items-baseline justify-between gap-3 border-b border-line py-3">
              <span>
                <span className="block">{s.topic}</span>
                <SubjectName name={s.subject} colour={s.colour} className="text-base text-soft" />
              </span>
              <span className="shrink-0 text-base text-soft">25 min</span>
            </li>
          ))}
        </ul>
      </figure>
    </div>
  )
}
