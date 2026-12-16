import type { Member } from '~/types/board'

export type Point = { x: number; y: number }
// What someone sees: the canvas point in the middle of their screen, and their zoom.
export type View = Point & { scale: number }

// What one open browser is doing right now. It goes to the others, but is never saved.
// Everything is in canvas coordinates, so it fits every screen size and zoom.
export interface Presence {
  cursor?: Point | null
  selectedId?: string | null
  view?: View
}

// Someone else who has the board open. Someone with two tabs open is two peers.
export type Peer = { id: string; user: Member } & Presence

// What the server tells about the others: who is already there, who comes, who goes, what they do.
export type PresenceMessage =
  | { type: 'welcome'; peers: Peer[] }
  | { type: 'join'; peer: Peer }
  | { type: 'leave'; id: string }
  | { type: 'presence'; id: string; changes: Presence }
