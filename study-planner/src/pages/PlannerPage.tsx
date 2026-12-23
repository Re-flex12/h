import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { PlanNotices } from '../components/PlanNotices'
import { Schedule } from '../components/Schedule'
import { StudyTime } from '../components/StudyTime'
import { SubjectCard } from '../components/SubjectCard'
import { SubjectForm } from '../components/SubjectForm'
import { usePageTitle } from '../components/usePageTitle'
import { replan } from '../domain/plan'
import { COLOURS } from '../domain/types'
import { updateData, useAppState } from '../state/store'

export function PlannerPage() {
  usePageTitle('Planner')
  const { data, today } = useAppState()
  const { hash, key } = useLocation()
  const [adding, setAdding] = useState(false)
  const [newest, setNewest] = useState<string | null>(null)
  const isEmpty = data.subjects.length === 0

  // Links such as /planner#study-time jump to their section.
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    target?.scrollIntoView()
    target?.focus({ preventScroll: true })
  }, [hash, key])

  const form = (
    <SubjectForm
      key={data.subjects.length}
      today={today}
      suggestedColour={
        COLOURS.find((c) => !data.subjects.some((s) => s.colour === c)) ??
        COLOURS[data.subjects.length % COLOURS.length]
      }
      onCancel={isEmpty ? undefined : () => setAdding(false)}
      onSave={(fields) => {
        const id = crypto.randomUUID()
        updateData((d, day) => replan({ ...d, subjects: [...d.subjects, { id, topics: [], ...fields }] }, day))
        setNewest(id)
        setAdding(false)
      }}
    />
  )

  return (
    <>
      <h1 className="text-4xl">Planner</h1>
      <p className="mt-2 mb-6 max-w-2xl text-soft">
        Your schedule updates as you type, and everything is saved automatically.
      </p>
      <PlanNotices />

      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        <div className="min-w-0 space-y-10">
          <section id="subjects" tabIndex={-1} aria-labelledby="subjects-title">
            <h2 id="subjects-title" className="text-2xl">
              Subjects and topics
            </h2>
            {isEmpty ? (
              <div className="card mt-4 p-4 sm:p-5">
                <p className="mb-4 text-soft">Start with your nearest exam or deadline. You can add the others after.</p>
                {form}
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {data.subjects.map((s) => (
                  <SubjectCard key={s.id} subject={s} isNew={s.id === newest} />
                ))}
                {adding ? (
                  <div className="card p-4 sm:p-5">{form}</div>
                ) : (
                  <button type="button" className="btn w-full sm:w-auto" onClick={() => setAdding(true)}>
                    Add another subject
                  </button>
                )}
              </div>
            )}
          </section>

          <section id="study-time" tabIndex={-1} aria-labelledby="time-title">
            <h2 id="time-title" className="mb-4 text-2xl">
              Study time
            </h2>
            <StudyTime />
          </section>
        </div>

        <section aria-labelledby="schedule-title" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="schedule-title" className="text-2xl">
              Your schedule
            </h2>
            {data.sessions.length > 0 && (
              <Link to="/today" className="btn btn-main">
                Go to Today
              </Link>
            )}
          </div>
          <Schedule />
        </section>
      </div>
    </>
  )
}
