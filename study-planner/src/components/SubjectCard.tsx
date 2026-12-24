import { useEffect, useRef, useState } from 'react'
import { daysBetween, formatDate } from '../domain/dates'
import { replan } from '../domain/plan'
import type { Subject } from '../domain/types'
import { updateData, useAppState } from '../state/store'
import { ConfirmDialog } from './Dialog'
import { plural, STRENGTH_LABEL } from './format'
import { SubjectForm } from './SubjectForm'
import { SubjectName } from './SubjectName'
import { TopicForm } from './TopicForm'

function updateSubject(id: string, change: (subject: Subject) => Subject) {
  updateData((data, today) =>
    replan({ ...data, subjects: data.subjects.map((s) => (s.id === id ? change(s) : s)) }, today),
  )
}

/** Moves focus once the dialog has closed, for when the button that opened it is gone. */
function focusSoon(find: () => HTMLElement | null) {
  requestAnimationFrame(() => find()?.focus())
}

function countdown(days: number) {
  if (days < 0) return 'Date has passed'
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`
}

export function SubjectCard({ subject, isNew }: { subject: Subject; isNew: boolean }) {
  const { today } = useAppState()
  const [editing, setEditing] = useState<'subject' | string | null>(null)
  const [deleting, setDeleting] = useState<'subject' | string | null>(null)
  // Open for a new subject, since topics come next. Otherwise out of the way.
  const [adding, setAdding] = useState(isNew)
  const card = useRef<HTMLElement>(null)
  const returnTo = useRef<string | null>(null)
  const days = daysBetween(today, subject.examDate)
  const deletingTopic = subject.topics.find((t) => t.id === deleting)

  // After an edit closes, put focus back on the button that opened it.
  useEffect(() => {
    if (editing !== null || returnTo.current === null) return
    card.current?.querySelector<HTMLElement>(`[data-edit="${returnTo.current}"]`)?.focus()
    returnTo.current = null
  }, [editing])
  const edit = (id: string) => {
    returnTo.current = id
    setEditing(id)
  }

  return (
    <article id={`subject-${subject.id}`} ref={card} aria-label={subject.name} tabIndex={-1} className="py-5">
      {editing === 'subject' ? (
        <SubjectForm
          today={today}
          initial={subject}
          onCancel={() => setEditing(null)}
          onDelete={() => setDeleting('subject')}
          onSave={(fields) => {
            updateSubject(subject.id, (s) => ({ ...s, ...fields }))
            setEditing(null)
          }}
        />
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div className="min-w-0">
            <h3 className="text-xl">
              <SubjectName name={subject.name} colour={subject.colour} />
            </h3>
            <p className="text-soft">
              {formatDate(subject.examDate)} · {countdown(days)}
            </p>
          </div>
          <div className="-mr-2">
            <button
              type="button"
              data-edit="subject"
              className="btn-text"
              aria-label={`Edit ${subject.name}`}
              onClick={() => edit('subject')}
            >
              Edit
            </button>
          </div>
        </div>
      )}
      {days <= 0 && (
        <p className="mt-2">
          No more sessions will be planned for this subject. If the date has changed, edit it to bring them back.
        </p>
      )}

      {subject.topics.length > 0 ? (
        <ul className="mt-2">
          {subject.topics.map((topic) => (
            <li key={topic.id} className={editing === topic.id ? 'py-3' : ''}>
              {editing === topic.id ? (
                <TopicForm
                  subjectName={subject.name}
                  initial={topic}
                  autoFocus
                  onCancel={() => setEditing(null)}
                  onDelete={() => setDeleting(topic.id)}
                  onSave={(fields) => {
                    updateSubject(subject.id, (s) => ({
                      ...s,
                      topics: s.topics.map((t) => (t.id === topic.id ? { ...t, ...fields } : t)),
                    }))
                    setEditing(null)
                  }}
                />
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 break-words">
                    {topic.name}{' '}
                    <span className="ml-1 text-base text-soft">{STRENGTH_LABEL[topic.strength].toLowerCase()}</span>
                  </p>
                  <div className="-mr-2 shrink-0">
                    <button
                      type="button"
                      data-edit={topic.id}
                      className="btn-text text-base"
                      aria-label={`Edit ${topic.name}`}
                      onClick={() => edit(topic.id)}
                    >
                      Edit
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-soft">No topics yet. Chapter titles from your syllabus are a good start.</p>
      )}

      {adding ? (
        <div className="mt-3">
          <TopicForm
            subjectName={subject.name}
            autoFocus
            onCancel={() => {
              setAdding(false)
              focusSoon(() => card.current?.querySelector('[data-add]') ?? null)
            }}
            onSave={(fields) =>
              updateSubject(subject.id, (s) => ({
                ...s,
                topics: [...s.topics, { id: crypto.randomUUID(), ...fields }],
              }))
            }
          />
        </div>
      ) : (
        <button
          type="button"
          data-add=""
          className="btn-text -ml-2"
          aria-label={`Add topics to ${subject.name}`}
          onClick={() => setAdding(true)}
        >
          Add topics
        </button>
      )}

      {deleting === 'subject' && (
        <ConfirmDialog
          title={`Delete ${subject.name}?`}
          confirmLabel="Delete subject"
          onConfirm={() => {
            updateData((data, day) =>
              replan({ ...data, subjects: data.subjects.filter((s) => s.id !== subject.id) }, day),
            )
            focusSoon(() => document.getElementById('subjects'))
          }}
          onClose={() => setDeleting(null)}
        >
          This also removes its {plural(subject.topics.length, 'topic')} and planned sessions. Time you've already
          studied still counts in your total.
        </ConfirmDialog>
      )}
      {deletingTopic && (
        <ConfirmDialog
          title={`Delete ${deletingTopic.name}?`}
          confirmLabel="Delete topic"
          onConfirm={() => {
            updateSubject(subject.id, (s) => ({ ...s, topics: s.topics.filter((t) => t.id !== deletingTopic.id) }))
            focusSoon(() => card.current)
          }}
          onClose={() => setDeleting(null)}
        >
          Its planned sessions will be removed from {subject.name}. Time you've already studied still counts in your
          total.
        </ConfirmDialog>
      )}
    </article>
  )
}
