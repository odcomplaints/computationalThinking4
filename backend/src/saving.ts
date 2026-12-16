import type { Command } from './live.js'
import { deleteObject, insertObject, updateObject } from './storage.js'

// Writes of one board run one after another, so a remove cannot overtake the add before it.
// The queue outlives the room, so writes still waiting keep their order after everyone left.
const queues = new Map<string, Promise<void>>()

function save(boardId: string, write: () => Promise<unknown>) {
  const queue = (queues.get(boardId) ?? Promise.resolve()).then(write).then(() => {}, error => console.error('Saving failed:', error))
  queues.set(boardId, queue)
}

// Updates come many times per second while dragging or typing. They are collected per object
// and saved once nothing changed for SAVE_DELAY.
const SAVE_DELAY = 300
const pendingUpdates = new Map<string, { changes: Record<string, unknown>; timer: ReturnType<typeof setTimeout> }>()

export function saveCommand(boardId: string, command: Command) {
  if (command.type === 'add') return save(boardId, () => insertObject(boardId, command.object))
  clearTimeout(pendingUpdates.get(command.id)?.timer)
  if (command.type === 'remove') {
    pendingUpdates.delete(command.id)
    return save(boardId, () => deleteObject(boardId, command.id))
  }
  const changes = { ...pendingUpdates.get(command.id)?.changes, ...command.changes }
  const timer = setTimeout(() => {
    pendingUpdates.delete(command.id)
    save(boardId, () => updateObject(boardId, command.id, changes))
  }, SAVE_DELAY)
  pendingUpdates.set(command.id, { changes, timer })
}
