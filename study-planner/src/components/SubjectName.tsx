import type { Colour } from '../domain/types'

/** Colour is only ever a helper: the subject's name always appears with it. */
export function SubjectName({ name, colour, className = '' }: { name: string; colour: Colour; className?: string }) {
  return (
    <span className={`inline-flex min-w-0 items-baseline gap-2 ${className}`}>
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full"
        style={{ background: `var(--s-${colour})` }}
      />
      <span className="min-w-0 break-words">{name}</span>
    </span>
  )
}
