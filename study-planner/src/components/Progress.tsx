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
    <div className="space-y-8">
      <section aria-labelledby="exams-title">
        <h2 id="exams-title" className="section-title">
          Exams and deadlines
        </h2>
        {exams.length === 0 ? (
          <p className="mt-2 text-soft">Nothing coming up.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {exams.map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0">
                  <SubjectName name={s.name} colour={s.colour} />
                  <span className="block pl-[1.125rem] text-base text-soft">{formatDate(s.examDate)}</span>
                </span>
                <span className="shrink-0">{s.days === 0 ? 'Today' : plural(s.days, 'day')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="progress-title">
        <h2 id="progress-title" className="section-title">
          So far
        </h2>
        <dl className="mt-3 space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <dt>
              Topics covered <span className="block text-base text-soft">Studied at least once</span>
            </dt>
            <dd className="shrink-0">
              {topicsCovered} of {topicsTotal}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt>Time studied</dt>
            <dd className="shrink-0">{formatMinutes(minutesStudied)}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
