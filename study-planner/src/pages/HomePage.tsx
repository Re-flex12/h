import { Link, Navigate } from 'react-router'
import { SubjectName } from '../components/SubjectName'
import { usePageTitle } from '../components/usePageTitle'
import { hasContent } from '../domain/plan'
import type { Colour } from '../domain/types'
import { useAccount } from '../state/account'
import { useAppState } from '../state/store'

const STEPS = [
  { title: 'Add your exams', text: 'List your subjects, their dates and the topics in each. Rate every topic weak, okay or strong.' },
  { title: 'Say when you can study', text: 'Set the minutes you really have on each day of the week. Days off count too.' },
  { title: 'Open Today and start', text: 'You get two or three short sessions a day. If you miss some, they move to another day.' },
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
    <>
      <section className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:py-8">
        <div>
          <h1 className="text-[2.6rem] leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
            Know exactly what to study <span className="highlight">today.</span>
          </h1>
          <p className="mt-5 max-w-xl text-xl text-soft">
            Tell us your exams, topics and free time, and we'll turn them into a short list of study sessions for each
            day.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/planner" className="btn btn-main px-6 text-lg">
              Plan my studying
            </Link>
            <Link to="/signup" className="btn px-6 text-lg">
              Create an account
            </Link>
          </div>
          <p className="mt-3 text-soft">You can start without an account and add one later.</p>
        </div>

        <figure className="mx-auto w-full max-w-sm lg:max-w-none">
          <div className="rounded-xl border-2 border-ink bg-card">
            <p className="border-b-2 border-ink px-5 py-3 font-display text-2xl font-bold">Tuesday</p>
            <ol className="divide-y divide-line px-5">
              {EXAMPLE.map((s, i) => (
                <li key={s.subject} className="flex items-center justify-between gap-3 py-4">
                  <div>
                    <SubjectName name={s.subject} colour={s.colour} className="text-base text-soft" />
                    <p className="font-semibold">
                      {i === 0 ? <span className="highlight">{s.topic}</span> : s.topic}
                    </p>
                  </div>
                  <span className="shrink-0 text-soft">25 min</span>
                </li>
              ))}
            </ol>
          </div>
          <figcaption className="mt-2 text-base text-soft">An example day. Start with the highlighted one.</figcaption>
        </figure>
      </section>

      <section aria-labelledby="how" className="mt-16 border-t border-line pt-10">
        <h2 id="how" className="text-3xl">
          How it works
        </h2>
        <ol className="mt-6 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <h3 className="text-xl">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-1 text-soft">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
