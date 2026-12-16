import type { BoardObject, ObjectTemplate, Rect, StyleChanges, TextObject } from '~/types/canvas-object'
import type { ObjectCommand } from '~/types/live'

const TEXT_DEFAULTS = { text: '', fontSize: FONT_SIZES.M, bold: false }

// Starting attributes of a new object, per variant. Only variants with text get text attributes.
const DEFAULTS: Record<BoardObject['type'], Rect & Partial<TextObject>> = {
  'sticky-note': { x: 0, y: 0, width: GRID_SIZE * 8, height: GRID_SIZE * 8, ...TEXT_DEFAULTS },
  'text': { x: 0, y: 0, width: GRID_SIZE * 10, height: GRID_SIZE * 3, ...TEXT_DEFAULTS },
  'circle': { x: 0, y: 0, width: GRID_SIZE * 6, height: GRID_SIZE * 6 },
  'ticket': { x: 0, y: 0, width: GRID_SIZE * 10, height: GRID_SIZE * 8, ...TEXT_DEFAULTS },
}

type ObjectChanges = Partial<Rect> & StyleChanges & { text?: string }

// The board state is the single source of truth for which objects exist and what they look like.
// Components only read it; every change goes through one of the functions below,
// which update the state right away and then send it as a command over the live connection.
// The others get the same command and apply it the same way (apply).
// credentials: the backend only lets members of the board in, so it needs the login cookies.
export function useBoard() {
  const api = $fetch.create({ baseURL: useRuntimeConfig().public.apiBase, credentials: 'include' })
  const objects = useState<BoardObject[]>('objects', () => [])
  const live = useLive()
  const presence = usePresence()
  const notice = useState<string | null>('notice', () => null)

  // Opens a board: the live connection first, then the objects as they are stored right now.
  // Changes to objects are applied here, everything about who is there goes to usePresence.
  // 'rejected': the server said no. Show why, and load the board again, because my window
  // may already show the change (e.g. a deleted ticket) that never happened on the server.
  async function load(id: string) {
    presence.clear()
    await live.connect(id, (message) => {
      if (message.type === 'create' || message.type === 'update' || message.type === 'delete') apply(message)
      else if (message.type === 'rejected') reject(id, message.reason)
      else presence.receive(message)
    })
    objects.value = await api<BoardObject[]>(`/boards/${id}/objects`)
  }

  async function reject(id: string, reason: string) {
    notice.value = reason
    objects.value = await api<BoardObject[]>(`/boards/${id}/objects`)
  }

  function close() {
    live.disconnect()
    presence.clear()
  }

  // Applies a command: my own changes and those of the others alike.
  function apply(command: ObjectCommand) {
    if (command.type === 'create') objects.value = [...objects.value, command.object]
    if (command.type === 'update') {
      objects.value = objects.value.map(object => (object.id === command.id ? ({ ...object, ...command.changes } as BoardObject) : object))
    }
    if (command.type === 'delete') objects.value = objects.value.filter(object => object.id !== command.id)
  }

  // A change made here: show it right away, then tell everyone else.
  function change(command: ObjectCommand) {
    apply(command)
    live.send(command)
  }

  function insert(object: BoardObject) {
    change({ type: 'create', object })
  }

  function addObject(template: ObjectTemplate, centerX: number, centerY: number) {
    const defaults = DEFAULTS[template.type]
    const id = crypto.randomUUID()
    const x = snapToGrid(centerX - defaults.width / 2)
    const y = snapToGrid(centerY - defaults.height / 2)
    insert({ ...defaults, ...template, id, x, y } as BoardObject)
    return id
  }

  // Works for every variant: the copy keeps all attributes except the id.
  // Votes and the assignee belong to the original, so the copy starts without them (the server strips them too).
  function addCopy(source: BoardObject) {
    const id = crypto.randomUUID()
    const { stickers: _stickers, ...copy } = source as BoardObject & { stickers?: unknown }
    const fresh = copy.type === 'ticket' ? { status: 'open', assigneeId: null } : {}
    insert({ ...copy, ...fresh, id } as BoardObject)
    return id
  }

  function removeObject(id: string) {
    change({ type: 'delete', id })
  }

  // Every change is sent right away, also while dragging: the others should see it move.
  // When to store it is up to the server.
  function updateObject(id: string, changes: ObjectChanges) {
    change({ type: 'update', id, changes: changes as Partial<BoardObject> })
  }

  function moveObject(id: string, x: number, y: number) {
    updateObject(id, { x, y })
  }

  function resizeObject(id: string, rect: Rect) {
    updateObject(id, rect)
  }

  function updateText(id: string, text: string) {
    updateObject(id, { text })
  }

  function updateStyle(id: string, changes: StyleChanges) {
    updateObject(id, changes)
  }

  return { objects: readonly(objects), notice, load, close, addObject, addCopy, removeObject, moveObject, resizeObject, updateText, updateStyle }
}
