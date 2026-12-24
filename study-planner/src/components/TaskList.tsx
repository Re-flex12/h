import { useId, useRef, useState, type FormEvent } from 'react'
import { daysBetween, formatDate, isLocalDate } from '../domain/dates'
import { sortTodos } from '../domain/todos'
import type { LocalDate, Todo, TodoList } from '../domain/types'
import { updateData, useAppState } from '../state/store'
import { ConfirmDialog } from './Dialog'
import { SubjectName } from './SubjectName'

type TaskFields = Pick<Todo, 'text' | 'dueDate' | 'notes' | 'subjectId'>

const setTodos = (change: (todos: Todo[]) => Todo[]) => updateData((d) => ({ ...d, todos: change(d.todos) }))

function dueText(dueDate: LocalDate, today: LocalDate, done: boolean) {
  const days = daysBetween(today, dueDate)
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  return `${days < 0 && !done ? 'Was due' : 'Due'} ${formatDate(dueDate)}`
}

interface Props {
  list: TodoList
  /** What one item is called, in lower case. */
  name: string
  empty: string
}

export function TaskList({ list, name, empty }: Props) {
  const { data, today } = useAppState()
  const [editing, setEditing] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Todo | 'done' | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const tasks = sortTodos(data.todos.filter((t) => t.list === list))
  const doneCount = tasks.filter((t) => t.done).length

  const focusSoon = (selector: string) =>
    requestAnimationFrame(() => container.current?.querySelector<HTMLElement>(selector)?.focus())
  const stopEditing = (id: string) => {
    setEditing(null)
    focusSoon(`[data-edit="${id}"]`)
  }

  return (
    <div ref={container}>
      {tasks.length > 0 ? (
        <ul className="mt-1 divide-y divide-line">
          {tasks.map((task) => {
            const subject = data.subjects.find((s) => s.id === task.subjectId)
            if (editing === task.id) {
              return (
                <li key={task.id} className="py-3">
                  <TaskForm
                    name={name}
                    initial={task}
                    onCancel={() => stopEditing(task.id)}
                    onSave={(fields) => {
                      setTodos((todos) => todos.map((t) => (t.id === task.id ? { ...t, ...fields } : t)))
                      stopEditing(task.id)
                    }}
                  />
                </li>
              )
            }
            return (
              <li key={task.id} className="relative py-1 pl-4">
                {/* The subject's colour. Its name is always written below as well. */}
                {subject && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-1.5 rounded-full"
                    style={{ background: `var(--s-${subject.colour})` }}
                  />
                )}
                <div className="flex items-start justify-between gap-1">
                  <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-3 py-2">
                    <input
                      type="checkbox"
                      className="mt-1 size-5 shrink-0 accent-ink"
                      checked={task.done}
                      aria-describedby={`${task.id}-info`}
                      onChange={() =>
                        setTodos((todos) => todos.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))
                      }
                    />
                    <span className={`min-w-0 break-words ${task.done ? 'text-soft line-through' : 'font-semibold'}`}>
                      {task.text}
                    </span>
                  </label>
                  <div className="flex shrink-0">
                    <button
                      type="button"
                      data-edit={task.id}
                      className="btn-text text-base"
                      aria-label={`Edit ${task.text}`}
                      onClick={() => setEditing(task.id)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-text -mr-2 text-base"
                      aria-label={`Delete ${task.text}`}
                      onClick={() => setDeleting(task)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div id={`${task.id}-info`} className="-mt-1 pb-2 pl-8 text-base text-soft empty:hidden">
                  {(subject || task.dueDate) && (
                    <p className="flex flex-wrap gap-x-4">
                      {task.dueDate && (
                        <span className={!task.done && task.dueDate <= today ? 'font-semibold text-ink' : ''}>
                          {dueText(task.dueDate, today, task.done)}
                        </span>
                      )}
                      {subject && <SubjectName name={subject.name} colour={subject.colour} />}
                    </p>
                  )}
                  {task.notes && <p className="break-words whitespace-pre-line">{task.notes}</p>}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-1 text-soft">{empty}</p>
      )}

      <div className="mt-3">
        <TaskForm
          name={name}
          onSave={(fields) =>
            setTodos((todos) => [...todos, { id: crypto.randomUUID(), list, done: false, ...fields }])
          }
        />
      </div>
      {doneCount > 0 && (
        <button type="button" className="btn-text mt-2 -ml-2 text-base" onClick={() => setDeleting('done')}>
          Clear {doneCount} finished
        </button>
      )}

      {deleting && (
        <ConfirmDialog
          title={deleting === 'done' ? `Clear ${doneCount} finished?` : `Delete this ${name}?`}
          confirmLabel={deleting === 'done' ? 'Clear finished' : `Delete ${name}`}
          onConfirm={() => {
            setTodos((todos) =>
              todos.filter((t) => (deleting === 'done' ? t.list !== list || !t.done : t.id !== deleting.id)),
            )
            focusSoon('[data-new]')
          }}
          onClose={() => setDeleting(null)}
        >
          {deleting === 'done' ? "Anything you haven't finished will stay." : deleting.text}
        </ConfirmDialog>
      )}
    </div>
  )
}

interface FormProps {
  name: string
  initial?: Todo
  onSave: (fields: TaskFields) => void
  onCancel?: () => void
}

function TaskForm({ name, initial, onSave, onCancel }: FormProps) {
  const { data } = useAppState()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initial?.text ?? '')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [subjectId, setSubjectId] = useState(initial?.subjectId ?? '')
  const [error, setError] = useState(false)
  // A quick to-do only needs a name, so the rest stays out of the way until wanted.
  const [open, setOpen] = useState(Boolean(initial))
  const subjectExists = data.subjects.some((s) => s.id === subjectId)

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(!text.trim())
    if (!text.trim()) {
      input.current?.focus()
      return
    }
    onSave({
      text: text.trim(),
      dueDate: isLocalDate(dueDate) ? dueDate : null,
      notes: notes.trim(),
      subjectId: subjectExists ? subjectId : null,
    })
    if (initial) return
    // Ready for the next one straight away.
    setText('')
    setDueDate('')
    setNotes('')
    setSubjectId('')
    input.current?.focus()
  }

  return (
    <form onSubmit={submit} noValidate aria-label={initial ? `Edit ${initial.text}` : `Add ${name}`}>
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor={`${id}-text`} className="label">
            {initial ? `Edit ${name}` : `New ${name}`}
          </label>
          <input
            ref={input}
            id={`${id}-text`}
            data-new={initial ? undefined : ''}
            className="input"
            maxLength={200}
            autoComplete="off"
            autoFocus={Boolean(initial)}
            value={text}
            aria-invalid={error}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => {
              setText(e.target.value)
              setError(false)
            }}
          />
        </div>
        {!open && (
          <button type="submit" className="btn">
            Add<span className="sr-only"> {name}</span>
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-base font-semibold">
          Write what you need to do.
        </p>
      )}

      {!initial && (
        <button
          type="button"
          className="btn-text -ml-2 text-base"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Hide due date, subject and details' : 'Add due date, subject and details'}
        </button>
      )}

      {open && (
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-due`} className="label">
              Due date <span className="font-normal text-soft">(optional)</span>
            </label>
            <input
              id={`${id}-due`}
              type="date"
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={`${id}-subject`} className="label">
              Subject <span className="font-normal text-soft">(optional)</span>
            </label>
            <select
              id={`${id}-subject`}
              className="input"
              value={subjectExists ? subjectId : ''}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              <option value="">{data.subjects.length > 0 ? 'None' : 'No subjects added yet'}</option>
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-notes`} className="label">
              Details <span className="font-normal text-soft">(optional)</span>
            </label>
            <textarea
              id={`${id}-notes`}
              rows={3}
              maxLength={2000}
              className="input py-2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" className="btn btn-main">
              {initial ? 'Save' : 'Add'} {name}
            </button>
            {onCancel && (
              <button type="button" className="btn" onClick={onCancel}>
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </form>
  )
}
