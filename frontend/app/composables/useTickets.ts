import type { TicketStatus } from '~/types/canvas-object'

// Everything in the idea pool the server has to decide on: who was first, who may.
// Unlike useBoard, nothing changes here right away. The command goes out, and the board
// changes once the server sends the update back to everyone (or a rejection to me).
export function useTickets() {
  const live = useLive()

  // Lead only: the idea becomes a ticket, with the same id and position.
  function promote(id: string) {
    live.send({ type: 'promote', id })
  }

  // Pick a ticket to work on. If someone else was faster, the server says so.
  function claim(id: string) {
    live.send({ type: 'claim', id })
  }

  // Give a ticket back, so someone else can pick it.
  function release(id: string) {
    live.send({ type: 'release', id })
  }

  function setStatus(id: string, status: Exclude<TicketStatus, 'open'>) {
    live.send({ type: 'status', id, status })
  }

  // Sticking the same emoji again takes it off again.
  function toggleSticker(id: string, emoji: string) {
    live.send({ type: 'sticker', id, emoji })
  }

  return { promote, claim, release, setStatus, toggleSticker }
}
