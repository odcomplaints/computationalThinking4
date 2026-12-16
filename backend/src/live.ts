import { randomUUID } from 'node:crypto'
import type { WSContext, WSEvents } from 'hono/ws'
import type { WebSocket } from 'ws'
import { saveCommand } from './saving.js'
import type { BoardObject, Member } from './storage.js'

// Commands change the board; they are passed on and saved.
export type Command =
  | { type: 'add'; object: BoardObject }
  | { type: 'update'; id: string; changes: Record<string, unknown> }
  | { type: 'remove'; id: string }

// Presence is what one open browser is doing right now. It is passed on, but never saved.
// cursor and view are in canvas coordinates; view is the point in the middle of the screen.
type Presence = {
  cursor?: { x: number; y: number } | null
  selectedId?: string | null
  view?: { x: number; y: number; scale: number }
}
// One open browser on the board. Someone with two tabs open is two peers.
type Peer = { id: string; user: Member } & Presence

// Only these fields may be changed. Everything else is dropped,
// otherwise an update with "board_id" would move the object onto another board.
const EDITABLE = ['x', 'y', 'width', 'height', 'text', 'fontSize', 'bold', 'color']
const PRESENCE = ['cursor', 'selectedId', 'view']

function pick(object: Record<string, unknown>, keys: string[]) {
  return Object.fromEntries(Object.entries(object).filter(([key]) => keys.includes(key)))
}

// Returns undefined for anything that is not a valid message; it is neither passed on nor saved.
function parseMessage(data: unknown): Command | { type: 'presence'; changes: Presence } | undefined {
  try {
    const message = JSON.parse(String(data))
    if (message.type === 'add' && typeof message.object?.id === 'string') return message
    if (message.type === 'remove' && typeof message.id === 'string') return message
    if (message.type === 'update' && typeof message.id === 'string' && typeof message.changes === 'object') {
      return { type: 'update', id: message.id, changes: pick(message.changes, EDITABLE) }
    }
    if (message.type === 'presence' && typeof message.changes === 'object') {
      return { type: 'presence', changes: pick(message.changes, PRESENCE) }
    }
  }
  catch {}
  return undefined
}

// One room per board: everyone who has the board open right now.
const rooms = new Map<string, Map<WebSocket, Peer>>()

function broadcast(room: Map<WebSocket, Peer>, message: object, except?: WebSocket) {
  const text = JSON.stringify(message)
  for (const socket of room.keys()) {
    if (socket !== except) socket.send(text)
  }
}

// Who has the board open right now, for the overview. Every user once, even with two tabs.
export function onlineUserIds(boardId: string) {
  return [...new Set([...(rooms.get(boardId)?.values() ?? [])].map(peer => peer.user.id))]
}

// An object someone else has selected is theirs until they let go; changes from others are dropped.
function isLockedByOther(room: Map<WebSocket, Peer>, socket: WebSocket, objectId: string) {
  return [...room].some(([other, peer]) => other !== socket && peer.selectedId === objectId)
}

// The handlers of one connection. Login and membership were already checked by the middleware.
export function joinRoom(boardId: string, user: Member): WSEvents<WebSocket> {
  const peer: Peer = { id: randomUUID(), user }
  return {
    // The newcomer learns who is already there; everyone else learns who came.
    onOpen(_event, ws: WSContext<WebSocket>) {
      const room = rooms.get(boardId) ?? new Map()
      rooms.set(boardId, room)
      ws.send(JSON.stringify({ type: 'welcome', peers: [...room.values()] }))
      broadcast(room, { type: 'join', peer })
      room.set(ws.raw!, peer)
    },
    // Sent on right away to everyone else in the room, not back to the sender.
    onMessage(event, ws) {
      const room = rooms.get(boardId)!
      const message = parseMessage(event.data)
      if (!message) return
      if (message.type === 'presence') {
        Object.assign(peer, message.changes)
        return broadcast(room, { type: 'presence', id: peer.id, changes: message.changes }, ws.raw)
      }
      if (message.type !== 'add' && isLockedByOther(room, ws.raw!, message.id)) return
      broadcast(room, message, ws.raw)
      saveCommand(boardId, message)
    },
    onClose(_event, ws) {
      const room = rooms.get(boardId)!
      room.delete(ws.raw!)
      if (room.size === 0) rooms.delete(boardId)
      else broadcast(room, { type: 'leave', id: peer.id })
    },
  }
}
