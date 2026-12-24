import { useId, useState, type FormEvent } from 'react'
import { addDays, isLocalDate } from '../domain/dates'
import { COLOURS, type Colour, type LocalDate, type Subject } from '../domain/types'

export type SubjectFields = Pick<Subject, 'name' | 'colour' | 'examDate'>

interface Props {
  today: LocalDate
  initial?: SubjectFields
  suggestedColour?: Colour
  nameLabel?: string
  submitLabel?: string
  onSave: (fields: SubjectFields) => void
  onCancel?: () => void
  onDelete?: () => void
}

export function SubjectForm({
  today,
  initial,
  suggestedColour = 'blue',
  nameLabel = 'Subject name',
  submitLabel = 'Add subject',
  onSave,
  onCancel,
  onDelete,
}: Props) {
  const id = useId()
  const [name, setName] = useState(initial?.name ?? '')
  const [colour, setColour] = useState<Colour>(initial?.colour ?? suggestedColour)
  const [examDate, setExamDate] = useState(initial?.examDate ?? '')
  const [errors, setErrors] = useState<{ name?: string; date?: string }>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!name.trim()) next.name = 'Enter a name.'
    if (!isLocalDate(examDate)) next.date = 'Choose the exam or deadline date.'
    // A date that has already passed may stay when only the name or colour is being edited.
    else if (examDate <= today && examDate !== initial?.examDate) {
      next.date = "Choose a date after today, so there's time to study."
    }
    setErrors(next)
    if (next.name || next.date) {
      document.getElementById(next.name ? `${id}-name` : `${id}-date`)?.focus()
      return
    }
    onSave({ name: name.trim(), colour, examDate })
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor={`${id}-name`}>
          {nameLabel}
        </label>
        <input
          id={`${id}-name`}
          className="input"
          value={name}
          maxLength={60}
          autoComplete="off"
          autoFocus={Boolean(onCancel)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${id}-name-error` : undefined}
          onChange={(e) => setName(e.target.value)}
        />
        {errors.name && (
          <p id={`${id}-name-error`} className="mt-1 text-base font-semibold">
            {errors.name}
          </p>
        )}
      </div>
      <div>
        <label className="label" htmlFor={`${id}-date`}>
          Exam or deadline date
        </label>
        <input
          id={`${id}-date`}
          type="date"
          className="input"
          value={examDate}
          min={addDays(today, 1)}
          aria-invalid={Boolean(errors.date)}
          aria-describedby={errors.date ? `${id}-date-error` : undefined}
          onChange={(e) => setExamDate(e.target.value)}
        />
        {errors.date && (
          <p id={`${id}-date-error`} className="mt-1 text-base font-semibold">
            {errors.date}
          </p>
        )}
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="label">
          Colour: <span className="font-normal capitalize">{colour}</span>
        </legend>
        <div className="-ml-1 flex flex-wrap">
          {COLOURS.map((c) => (
            <label key={c} className="relative grid size-11 place-items-center">
              <input
                type="radio"
                name={`${id}-colour`}
                value={c}
                aria-label={c}
                checked={colour === c}
                onChange={() => setColour(c)}
                className="peer size-7 appearance-none rounded-full"
                style={{ background: `var(--s-${c})` }}
              />
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="pointer-events-none absolute size-4 fill-none stroke-page stroke-[3.5] opacity-0 peer-checked:opacity-100"
              >
                <path d="m5 13 4 4L19 7" />
              </svg>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" className="btn btn-main">
          {initial ? 'Save subject' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        {onDelete && (
          <button type="button" className="btn-text sm:ml-auto" onClick={onDelete}>
            Delete subject
          </button>
        )}
      </div>
    </form>
  )
}
