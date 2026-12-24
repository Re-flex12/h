import { useId, useRef, useState, type FormEvent } from 'react'
import { SESSIONS_NEEDED, type Strength, type Topic } from '../domain/types'
import { plural, STRENGTH_LABEL } from './format'

export type TopicFields = Pick<Topic, 'name' | 'strength'>

interface Props {
  subjectName: string
  initial?: TopicFields
  autoFocus?: boolean
  onSave: (fields: TopicFields) => void
  onCancel?: () => void
  onDelete?: () => void
}

export function TopicForm({ subjectName, initial, autoFocus, onSave, onCancel, onDelete }: Props) {
  const id = useId()
  const nameInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(initial?.name ?? '')
  const [strength, setStrength] = useState<Strength>(initial?.strength ?? 'weak')
  const [error, setError] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    nameInput.current?.focus()
    setError(!name.trim())
    if (!name.trim()) return
    onSave({ name: name.trim(), strength })
    // Ready for the next topic straight away.
    if (!initial) setName('')
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={initial ? `Edit ${initial.name}` : `Add a topic to ${subjectName}`}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
    >
      <div className="col-span-2 sm:col-span-1">
        <label className="label" htmlFor={`${id}-name`}>
          {initial ? 'Topic' : 'New topic'}
        </label>
        <input
          ref={nameInput}
          id={`${id}-name`}
          className="input"
          value={name}
          maxLength={100}
          autoComplete="off"
          autoFocus={autoFocus}
          aria-invalid={error}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => {
            setName(e.target.value)
            setError(false)
          }}
        />
      </div>
      <div>
        <label className="label" htmlFor={`${id}-strength`}>
          How well you know it
        </label>
        <select
          id={`${id}-strength`}
          className="input"
          value={strength}
          onChange={(e) => setStrength(e.target.value as Strength)}
        >
          {(Object.keys(SESSIONS_NEEDED) as Strength[]).map((s) => (
            <option key={s} value={s}>
              {STRENGTH_LABEL[s]} ({plural(SESSIONS_NEEDED[s], 'session')})
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn">
          {initial ? 'Save' : 'Add'}
          <span className="sr-only"> topic</span>
        </button>
        {!initial && onCancel && (
          <button type="button" className="btn-text" onClick={onCancel}>
            Done
          </button>
        )}
      </div>
      {initial && (
        <div className="col-span-full -mx-2 -mt-2 flex">
          <button type="button" className="btn-text" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn-text" onClick={onDelete}>
            Delete topic
          </button>
        </div>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="col-span-full text-base font-semibold">
          Enter a topic name.
        </p>
      )}
    </form>
  )
}
