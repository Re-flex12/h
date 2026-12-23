import { daysBetween, formatDate } from '../domain/dates'
import { studyStats } from '../domain/plan'
import { useAppState } from '../state/store'
import { formatMinutes, plural } from './format'
import { SubjectName } from './SubjectName'

export function Progress() {
  const { data, today } = useAppState()
  const { topicsCovered, topicsTotal, minutesStudied } = studyStats(data)
  const exams = data.subjects
    .map((s) => ({ ...s, days: daysBetween(today, s.examDate) }))
    .filter((s) => s.days >= 0)
    .sort((a, b) => a.days - b.days)

  return (
    <div className="card divide-y divide-line px-5">
      <section aria-labelledby="exams-title" className="py-5">
        <h2 id="exams-title" className="text-xl">
          Exams and deadlines
        </h2>
        {exams.length === 0 ? (
          <p className="mt-2 text-soft">Nothing coming up.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {exams.map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0">
                  <SubjectName name={s.name} colour={s.colour} />
                  <span className="block pl-5 text-base text-soft">{formatDate(s.examDate)}</span>
                </span>
                <strong className="shrink-0">{s.days === 0 ? 'Today' : plural(s.days, 'day')}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="progress-title" className="py-5">
        <h2 id="progress-title" className="text-xl">
          So far
        </h2>
        <dl className="mt-2 space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <dt>
              Topics covered <span className="block text-base text-soft">Studied at least once</span>
            </dt>
            <dd className="shrink-0 font-bold">
              {topicsCovered} of {topicsTotal}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt>Time studied</dt>
            <dd className="shrink-0 font-bold">{formatMinutes(minutesStudied)}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
