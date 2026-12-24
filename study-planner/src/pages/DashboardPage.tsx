import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { formatMinutes, plural } from '../components/format'
import { PlanNotices } from '../components/PlanNotices'
import { SubjectForm } from '../components/SubjectForm'
import { SubjectName } from '../components/SubjectName'
import { nextColour } from '../components/colours'
import { usePageTitle } from '../components/usePageTitle'
import { TaskList } from '../components/TaskList'
import { quoteFor } from '../content/quotes'
import { daysBetween, formatDate, relativeDay } from '../domain/dates'
import { replan } from '../domain/plan'
import { cityOf } from '../domain/timeZones'
import { updateData, useAppState } from '../state/store'

export function DashboardPage() {
  usePageTitle('Dashboard')
  const { today } = useAppState()
  return (
    <>
      <header className="mb-9">
        <Clock />
        <p className="mt-1 font-quote text-soft italic">{quoteFor(today)}</p>
      </header>
      <PlanNotices />
      <div className="grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:items-start">
        <TodayAndTodos />
        <div className="grid min-w-0 gap-12">
          <Homework />
          <UpcomingExams />
        </div>
      </div>
    </>
  )
}

function Clock() {
  const { today, timeZone } = useAppState()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])
  const time = now.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timeZone ?? undefined,
  })
  return (
    <div className="flex flex-wrap items-baseline gap-x-3">
      <h1 className="text-4xl">
        <time dateTime={today}>{formatDate(today, 'long')}</time>
      </h1>
      <p className="text-2xl text-soft tabular-nums">
        <time>{time}</time>
        {timeZone && <span className="text-base"> {cityOf(timeZone)}</span>}
      </p>
    </div>
  )
}

function TodayAndTodos() {
  const { data, today } = useAppState()
  const sessions = data.sessions.filter((s) => s.date === today)

  return (
    <div className="min-w-0 space-y-12">
      <section aria-labelledby="sessions-title">
        <h2 id="sessions-title" className="section-title flex items-baseline justify-between gap-3">
          Study today
          {sessions.length > 0 && (
            <span className="text-base font-normal text-soft">
              {formatMinutes(sessions.reduce((sum, s) => sum + s.minutes, 0))}
            </span>
          )}
        </h2>
        {sessions.length > 0 ? (
          <>
            <ul className="mt-2">
              {sessions.map((session) => {
                const subject = data.subjects.find((s) => s.id === session.subjectId)
                const topic = subject?.topics.find((t) => t.id === session.topicId)
                return (
                  subject &&
                  topic && (
                    <li key={session.id} className="flex items-baseline justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className="block break-words">{topic.name}</span>
                        <SubjectName name={subject.name} colour={subject.colour} className="text-base text-soft" />
                      </span>
                      <span className="shrink-0 text-base text-soft">{session.minutes} min</span>
                    </li>
                  )
                )
              })}
            </ul>
            <Link to="/today" className="btn btn-main mt-3">
              Start
            </Link>
          </>
        ) : (
          <NoSessions />
        )}
      </section>
      <section aria-labelledby="todo-title">
        <h2 id="todo-title" className="section-title">
          To do
        </h2>
        <TaskList list="todo" name="to-do" empty="Nothing on your list." />
      </section>
    </div>
  )
}

function Homework() {
  return (
    <section aria-labelledby="homework-title" className="min-w-0">
      <h2 id="homework-title" className="section-title">
        Homework
      </h2>
      <TaskList list="homework" name="homework" empty="Nothing due." />
    </section>
  )
}

function NoSessions() {
  const { data, today } = useAppState()
  const doneToday = data.log.filter((e) => e.date === today).length
  const next = data.sessions.map((s) => s.date).sort()[0]
  let message = 'Add an exam and its topics, and your study sessions will show up here.'
  if (next) {
    const when = relativeDay(next, today).replace('Tomorrow', 'tomorrow')
    message = `${doneToday > 0 ? 'All done for today.' : 'Nothing planned today.'} Your next session is ${when}.`
  } else if (doneToday > 0) message = 'All done for today.'
  else if (data.subjects.length > 0) message = 'Nothing planned. Add topics to an exam to get study sessions.'
  return (
    <>
      <p className="mt-3 text-soft">{message}</p>
      <Link to="/planner" className="btn mt-3">
        Open the planner
      </Link>
    </>
  )
}

function UpcomingExams() {
  const { data, today } = useAppState()
  const [adding, setAdding] = useState(false)
  const addButton = useRef<HTMLButtonElement>(null)
  const exams = data.subjects.filter((s) => s.examDate >= today).sort((a, b) => a.examDate.localeCompare(b.examDate))
  const close = () => {
    setAdding(false)
    requestAnimationFrame(() => addButton.current?.focus())
  }

  return (
    <section aria-labelledby="upcoming-title" className="min-w-0">
      <h2 id="upcoming-title" className="section-title">
        Exams
      </h2>
      {exams.length === 0 ? (
        <p className="mt-3 text-soft">No exams yet.</p>
      ) : (
        <ul className="mt-2">
          {exams.map((s) => {
            const days = daysBetween(today, s.examDate)
            return (
              <li key={s.id} className="flex items-baseline justify-between gap-3 py-2">
                <span className="min-w-0">
                  <SubjectName name={s.name} colour={s.colour} />
                  <span className="block pl-[1.125rem] text-base text-soft">{formatDate(s.examDate)}</span>
                  {s.topics.length === 0 && days > 0 && (
                    <Link to={`/planner#subject-${s.id}`} className="link ml-[1.125rem] text-base">
                      Add topics<span className="sr-only"> for {s.name}</span>
                    </Link>
                  )}
                </span>
                <span className="shrink-0">{days === 0 ? 'Today' : plural(days, 'day')}</span>
              </li>
            )
          })}
        </ul>
      )}
      {adding ? (
        <div className="mt-4">
          <SubjectForm
            today={today}
            suggestedColour={nextColour(data.subjects)}
            nameLabel="Exam or subject"
            submitLabel="Add exam"
            onCancel={close}
            onSave={(fields) => {
              updateData((d, day) =>
                replan({ ...d, subjects: [...d.subjects, { id: crypto.randomUUID(), topics: [], ...fields }] }, day),
              )
              close()
            }}
          />
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
          <button ref={addButton} type="button" className="btn" onClick={() => setAdding(true)}>
            Add an exam
          </button>
          {data.subjects.length > 0 && (
            <Link to="/planner#subjects" className="btn-text">
              Edit exams
            </Link>
          )}
        </div>
      )}
    </section>
  )
}
