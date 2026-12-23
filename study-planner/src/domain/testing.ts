import { emptyData, type AppData, type LocalDate, type Strength, type Subject } from './types'

/** Test helper: subject('Bio', '2026-01-20', 'weak', 'okay') has topics Bio-0 and Bio-1. */
export function subject(name: string, examDate: LocalDate, ...strengths: Strength[]): Subject {
  return {
    id: name,
    name,
    colour: 'blue',
    examDate,
    topics: strengths.map((strength, i) => ({ id: `${name}-${i}`, name: `${name} topic ${i}`, strength })),
  }
}

export function makeData(changes: Partial<AppData>): AppData {
  return { ...emptyData(), availability: [75, 75, 75, 75, 75, 75, 75], ...changes }
}
