import { useState } from 'react'
import { addDays, formatDate, relativeDay, weekdayOf } from '../domain/dates'
import { findShortfall, isExamClosed } from '../domain/plan'
import { useAppState } from '../state/store'
import { formatMinutes } from './format'
import { SubjectName } from './SubjectName'

const FIRST_DAYS = 7

export function Schedule() {
  const { data, today } = useAppState()
  const [showAll, setShowAll] = useState(false)
  const open = data.subjects.filter((s) => !isExamClosed(s, today))

  if (data.sessions.length === 0) {
    let message = 'Add a subject and its topics, and your day-by-day schedule will appear here.'
    if (findShortfall(data, today).length > 0) message = 'Your schedule will appear here once there is time for it.'
    else if (open.some((s) => s.topics.length > 0))
      message = "Every planned session is done. To keep going, rate a topic weaker and it'll get more sessions."
    else if (open.length > 0) message = 'Add topics to your subjects, and your day-by-day schedule will appear here.'
    else if (data.subjects.length > 0)
      message = 'All your exam dates have passed. Add your next exam to start a new schedule.'
    return <p className="card p-5 text-soft">{message}</p>
  }

  const subjects = new Map(data.subjects.map((s) => [s.id, s]))
  const byDay = Map.groupBy(data.sessions, (s) => s.date)
  const exams = Map.groupBy(open, (s) => s.examDate)
  const dates = [...new Set([...byDay.keys(), ...exams.keys()])].sort()
  const shown = showAll ? dates : dates.slice(0, FIRST_DAYS)

  return (
    <>
      <ol className="space-y-3">
        {shown.map((date) => {
          const sessions = byDay.get(date) ?? []
          return (
            <li key={date} className="card p-4">
              <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 text-lg">
                <span className={date === today ? 'highlight' : ''}>{relativeDay(date, today)}</span>
                {sessions.length > 0 && (
                  <span className="font-sans text-base font-normal text-soft">
                    {date <= addDays(today, 1) && `${formatDate(date)} · `}
                    {formatMinutes(sessions.reduce((sum, s) => sum + s.minutes, 0))} of{' '}
                    {formatMinutes(data.availability[weekdayOf(date)]!)}
                  </span>
                )}
              </h3>
              <ul>
                {exams.get(date)?.map((s) => (
                  <li key={s.id} className="mt-2 font-semibold">
                    <SubjectName name={`${s.name}: exam or deadline`} colour={s.colour} />
                  </li>
                ))}
                {sessions.map((session) => {
                  const subject = subjects.get(session.subjectId)!
                  const topic = subject.topics.find((t) => t.id === session.topicId)
                  return (
                    <li key={session.id} className="mt-2 flex items-baseline justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block font-semibold break-words">{topic?.name}</span>
                        <SubjectName name={subject.name} colour={subject.colour} className="text-base text-soft" />
                      </span>
                      <span className="shrink-0 text-base text-soft">{session.minutes} min</span>
                    </li>
                  )
                })}
              </ul>
            </li>
          )
        })}
      </ol>
      {dates.length > FIRST_DAYS && (
        <button type="button" className="btn mt-4 w-full" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer days' : `Show all ${dates.length} days`}
        </button>
      )}
    </>
  )
}
