import { Link } from 'react-router'
import { findShortfall } from '../domain/plan'
import { dismissRolled, useAppState } from '../state/store'
import { formatMinutes, joinNames, plural } from './format'

/** Explains, without fuss, what happened to sessions from earlier days. */
function RolledNotice() {
  const { rolled } = useAppState()
  if (!rolled) return null
  const { moved, unplaced, closed } = rolled
  return (
    <div role="status" className="card mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4">
      <div>
        {moved > 0 && (
          <p>
            Your plan is up to date. {plural(moved, 'session')} from earlier {moved === 1 ? 'has' : 'have'} a new day.
          </p>
        )}
        {unplaced > 0 && <p>{plural(unplaced, 'session')} couldn't fit before the exam. See your options below.</p>}
        {closed.map((c) => (
          <p key={c.name}>
            {c.name} has reached its exam date, so its last {plural(c.count, 'session')} came off the plan.
          </p>
        ))}
      </div>
      <button type="button" className="btn-text -ml-2" onClick={dismissRolled}>
        Dismiss
      </button>
    </div>
  )
}

/** Says clearly when the work doesn't fit, and what would help. */
function ShortfallNotice() {
  const { data, today } = useAppState()
  const shortfall = findShortfall(data, today)
  if (shortfall.length === 0) return null

  const total = shortfall.reduce((sum, s) => sum + s.count, 0)
  const subjects = [...new Set(shortfall.map((s) => s.subject.name))]
  const noTime = data.availability.every((minutes) => minutes < data.sessionMinutes)

  return (
    <section aria-labelledby="shortfall-title" className="mb-6 rounded-xl border-2 border-ink bg-mark-soft p-4 sm:p-5">
      <h2 id="shortfall-title" className="text-xl">
        {noTime
          ? 'Add some study time to get a schedule'
          : `${plural(total, 'session')} ${total === 1 ? "doesn't" : "don't"} fit yet`}
      </h2>
      <p className="mt-1">
        {noTime
          ? `No day has room for a ${data.sessionMinutes}-minute session at the moment.`
          : `There isn't enough time before your ${joinNames(subjects)} ${subjects.length === 1 ? 'exam' : 'exams'} for everything. You're about ${formatMinutes(total * data.sessionMinutes)} short.`}
      </p>
      <details className="mt-2">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">See which topics are affected</summary>
        <ul className="list-disc pl-5">
          {shortfall.map(({ subject, topic, count }) => (
            <li key={topic.id}>
              {subject.name}: {topic.name} ({plural(count, 'session')} left out)
            </li>
          ))}
        </ul>
      </details>
      <p className="mt-2">
        You can{' '}
        <Link to="/planner#study-time" className="link">
          add study time
        </Link>{' '}
        or{' '}
        <Link to="/planner#subjects" className="link">
          remove or re-rate topics
        </Link>
        .
      </p>
    </section>
  )
}

export const PlanNotices = () => (
  <>
    <RolledNotice />
    <ShortfallNotice />
  </>
)
