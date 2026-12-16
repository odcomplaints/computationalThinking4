import type { BoardObject, Rect, StyleChanges } from '~/types/canvas-object'

export type ObjectChanges = Partial<Rect> & StyleChanges & { text?: string }

// Every change to a board is a command. It changes the own state right away
// and goes to everyone else who has the board open.
export type Command =
  | { type: 'add'; object: BoardObject }
  | { type: 'update'; id: string; changes: ObjectChanges }
  | { type: 'remove'; id: string }
