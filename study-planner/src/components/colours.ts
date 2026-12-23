import { COLOURS, type Colour, type Subject } from '../domain/types'

/** Suggests a colour no other subject has yet, while there are any left. */
export const nextColour = (subjects: Subject[]): Colour =>
  COLOURS.find((c) => !subjects.some((s) => s.colour === c)) ?? COLOURS[subjects.length % COLOURS.length]!
