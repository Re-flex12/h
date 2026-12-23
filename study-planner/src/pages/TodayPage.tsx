import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { FocusPanel, type SessionResult } from '../components/FocusPanel'
import { formatMinutes, plural } from '../components/format'
import { PlanNotices } from '../components/PlanNotices'
import { Progress } from '../components/Progress'
import { SubjectName } from '../components/SubjectName'
import { usePageTitle } from '../components/usePageTitle'
import { formatDate, relativeDay, weekdayOf } from '../domain/dates'
import { findShortfall, finishSession, isExamClosed } from '../domain/plan'
import type { AppData, PlannedSession } from '../domain/types'
import { updateData, useAppState } from '../state/store'

interface Finished {
  message: string
  /** The plan before the answer, so a mis-tap can be undone. */
  before: AppData
  after: AppData
}

export function TodayPage() {
  usePageTitle('Today')
  const { data, today } = useAppState()
  const [selected, setSelected] = useState<string | null>(null)
  const [finished, setFinished] = useState<Finished | null>(null)
  const result = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (finished) result.current?.focus()
  }, [finished])

  const find = (session: PlannedSession) => {
    const subject = data.subjects.find((s) => s.id === session.subjectId)
    const topic = subject?.topics.find((t) => t.id === session.topicId)
    return subject && topic ? { subject, topic } : null
  }

  const todays = data.sessions.filter((s) => s.date === today)
  const current = data.timer?.session ?? todays.find((s) => s.id === selected) ?? todays[0]
  const details = current && find(current)
  // Leave out the session in the panel; after a rebuild it may only match by topic.
  const inPanel =
    todays.find((s) => s.id === current?.id) ?? todays.find((s) => s.topicId === current?.topicId)
  const others = todays.filter((s) => s !== inPanel)
  const doneToday = data.log.filter((e) => e.date === today)

  function finish(session: PlannedSession, topicName: string, answer: SessionResult) {
    const after = finishSession(data, session, { ...answer, id: crypto.randomUUID() }, today)
    const next = after.sessions.filter((s) => s.topicId === session.topicId).map((s) => s.date).sort()[0]
    const when = next === undefined ? null : relativeDay(next, today)
    const day = when === 'Today' || when === 'Tomorrow' ? when.toLowerCase() : when && `on ${when}`
    const messages = {
      'got-it': `${topicName} is ticked off.`,
      'more-practice': day
        ? `Done, and there's one more session for ${topicName}. The next is ${day}.`
        : `Done. There's no free time left for another ${topicName} session, so see your options below.`,
      unfinished: day
        ? `No problem. ${topicName} is back in your plan ${day}.`
        : `There's no free time left for ${topicName} before the exam, so see your options below.`,
    }
    updateData(() => after)
    setSelected(null)
    setFinished({ message: messages[answer.outcome], before: data, after })
  }

  return (
    <>
      <h1 className="text-4xl">
        <span className="highlight">Today</span>
      </h1>
      <p className="mt-2 mb-6 text-soft">
        {formatDate(today, 'long')}
        {todays.length > 0 &&
          ` · ${plural(todays.length, 'session')} to do, ${formatMinutes(todays.reduce((sum, s) => sum + s.minutes, 0))}`}
        {doneToday.length > 0 && ` · ${doneToday.length} done`}
      </p>

      {data.subjects.length === 0 ? (
        <div className="card max-w-2xl p-6">
          <h2 className="text-2xl">Let's work out where to start</h2>
          <p className="mt-2 text-soft">
            Add your first exam and a few topics. As soon as you do, today's sessions will be waiting here.
          </p>
          <Link to="/planner" className="btn btn-main mt-5">
            Plan my studying
          </Link>
        </div>
      ) : (
        <>
          <PlanNotices />
          <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr] lg:items-start">
            <div className="min-w-0 space-y-6">
              {finished && (
                <div
                  ref={result}
                  tabIndex={-1}
                  role="status"
                  className="card flex flex-wrap items-center justify-between gap-x-4 p-4"
                >
                  <p>{finished.message}</p>
                  {data === finished.after && (
                    <button
                      type="button"
                      className="btn-text -ml-2"
                      onClick={() => {
                        updateData(() => finished.before)
                        setFinished(null)
                      }}
                    >
                      Undo
                    </button>
                  )}
                </div>
              )}

              {current && details ? (
                <FocusPanel
                  key={`${current.id}-${data.log.length}`}
                  session={current}
                  subject={details.subject}
                  topic={details.topic}
                  timer={data.timer}
                  onFinish={(answer) => finish(current, details.topic.name, answer)}
                />
              ) : (
                <NothingToday done={doneToday.length > 0} />
              )}

              {others.length > 0 && (
                <section aria-labelledby="next-title">
                  <h2 id="next-title" className="text-xl">
                    Also today
                  </h2>
                  <ul className="card mt-3 divide-y divide-line px-4">
                    {others.map((session) => {
                      const d = find(session)
                      return (
                        d && (
                          <li key={session.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="font-semibold break-words">{d.topic.name}</p>
                              <p className="text-base text-soft">
                                <SubjectName name={d.subject.name} colour={d.subject.colour} /> · {session.minutes} min
                              </p>
                            </div>
                            {!data.timer && (
                              <button
                                type="button"
                                className="btn shrink-0"
                                aria-label={`Do this now: ${d.topic.name}`}
                                onClick={() => {
                                  setSelected(session.id)
                                  document.getElementById('main')?.focus()
                                }}
                              >
                                Do this now
                              </button>
                            )}
                          </li>
                        )
                      )
                    })}
                  </ul>
                </section>
              )}
            </div>
            <Progress />
          </div>
        </>
      )}
    </>
  )
}

function NothingToday({ done }: { done: boolean }) {
  const { data, today } = useAppState()
  const nextDate = data.sessions.map((s) => s.date).sort()[0]
  const open = data.subjects.filter((s) => !isExamClosed(s, today))
  const upcoming = nextDate !== undefined && `Your next sessions are ${relativeDay(nextDate, today).replace('Tomorrow', 'tomorrow')}.`

  let title = 'Nothing planned for today'
  let text = upcoming || ''
  if (done && upcoming) {
    title = "That's everything for today"
  } else if (upcoming) {
    if (data.availability[weekdayOf(today)] === 0) title = 'Today is a day off'
    else text = `There's enough time to space things out. ${upcoming}`
  } else if (findShortfall(data, today).length > 0) {
    text = "Some sessions still need a place. You'll find your options at the top of this page."
  } else if (open.length === 0) {
    title = 'No upcoming exams'
    text = 'When you know your next exam or deadline, add it to the planner.'
  } else if (open.some((s) => s.topics.length > 0)) {
    title = "You've done every planned session"
    text = 'If a topic still feels shaky, rate it weaker in the planner and it will get more sessions.'
  } else {
    title = 'Add some topics to get going'
    text = 'Your subjects are in. List the topics for each one and your sessions will appear here.'
  }

  return (
    <div className="card p-6">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 text-soft">{text}</p>
      <Link to="/planner" className="btn mt-5">
        Open the planner
      </Link>
    </div>
  )
}
