import type { Todo } from './types'

/** Soonest due first, undated last. Otherwise in the order they were added. */
export const sortTodos = (todos: Todo[]): Todo[] =>
  todos.toSorted((a, b) =>
    a.dueDate === b.dueDate ? 0 : a.dueDate === null ? 1 : b.dueDate === null ? -1 : a.dueDate.localeCompare(b.dueDate),
  )
