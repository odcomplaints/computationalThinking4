import type { BoardObject, TicketStatus } from '~/types/canvas-object'

// Every change on the board is a small command. The same commands go to the server
// and from there to everyone else who has the board open.
export type ObjectCommand =
  | { type: 'create'; object: BoardObject }
  | { type: 'update'; id: string; changes: Partial<BoardObject> }
  | { type: 'delete'; id: string }

// Commands the server has to decide on (who was first, who may). They are not applied
// right away: the answer comes back as an ordinary update for everyone, or as 'rejected' for the sender.
export type TicketCommand =
  | { type: 'promote'; id: string }
  | { type: 'claim'; id: string }
  | { type: 'release'; id: string }
  | { type: 'status'; id: string; status: Exclude<TicketStatus, 'open'> }
  | { type: 'sticker'; id: string; emoji: string }

// What a window shows: the canvas point in its middle, and the zoom.
// The middle, not the corner, so it fits windows of every size.
export type Viewport = { x: number; y: number; scale: number }

// Where my pointer is, what I am looking at and what I have selected. Never stored; the server adds who sent it.
export type PresenceCommand =
  | { type: 'cursor'; x: number; y: number }
  | { type: 'cursor-hide' }
  | ({ type: 'viewport' } & Viewport)
  | { type: 'select'; id: string | null }

// Another window on the same board. Every window is its own connection, so one person can have several.
export type Peer = {
  connectionId: string
  name: string
  avatarUrl?: string
  cursor?: { x: number; y: number }
  viewport?: Viewport
  selectedId?: string | null
}

// What the server sends: the commands of the others, who is there, who comes and who leaves.
export type LiveMessage =
  | ObjectCommand
  | { type: 'rejected'; id: string; reason: string }
  | { type: 'presence'; peers: Peer[] }
  | ({ type: 'join' } & Peer)
  | { type: 'cursor'; connectionId: string; x: number; y: number }
  | { type: 'cursor-hide'; connectionId: string }
  | ({ type: 'viewport'; connectionId: string } & Viewport)
  | { type: 'select'; connectionId: string; id: string | null }
  | { type: 'leave'; connectionId: string }
