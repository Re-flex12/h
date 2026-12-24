import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { nextColour } from '../components/colours'
import { PlanNotices } from '../components/PlanNotices'
import { Schedule } from '../components/Schedule'
import { StudyTime } from '../components/StudyTime'
import { SubjectCard } from '../components/SubjectCard'
import { SubjectForm } from '../components/SubjectForm'
import { usePageTitle } from '../components/usePageTitle'
import { replan } from '../domain/plan'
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
      suggestedColour={nextColour(data.subjects)}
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
      <div className="mt-6">
        <PlanNotices />
      </div>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 lg:items-start">
        <div className="min-w-0 space-y-12">
          <section id="subjects" tabIndex={-1} aria-labelledby="subjects-title">
            <h2 id="subjects-title" className="section-title">
              Subjects
            </h2>
            {isEmpty ? (
              <div className="mt-4">
                <p className="mb-4 text-soft">
                  Start with your nearest exam or deadline. You can add the others after.
                </p>
                {form}
              </div>
            ) : (
              <div className="divide-y divide-line">
                {data.subjects.map((s) => (
                  <SubjectCard key={s.id} subject={s} isNew={s.id === newest} />
                ))}
                {adding ? (
                  <div className="pt-5">{form}</div>
                ) : (
                  <div className="pt-4">
                    <button type="button" className="btn" onClick={() => setAdding(true)}>
                      Add another subject
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          <section id="study-time" tabIndex={-1} aria-labelledby="time-title">
            <h2 id="time-title" className="section-title mb-4">
              Study time
            </h2>
            <StudyTime />
          </section>
        </div>

        <section aria-labelledby="schedule-title" className="min-w-0">
          <h2 id="schedule-title" className="section-title">
            Your schedule
          </h2>
          <Schedule />
        </section>
      </div>
    </>
  )
}
