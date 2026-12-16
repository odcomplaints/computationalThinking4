import type { Role } from './storage.js'
import type { Ticket } from './storage-tickets.js'

// Authorization in one place: who may do what with ideas and tickets.
// Each rule returns undefined if the action is allowed, otherwise the reason it is not.
// The frontend hides buttons according to the same rules, but only this file decides.
export type Actor = { id: string; role: Role }

const STATUSES = ['doing', 'done']
export const EMOJIS = ['👍', '❤️', '🔥']

export function canPromote(actor: Actor, object: Ticket) {
  if (actor.role !== 'lead') return 'Nur Leads machen aus Ideen Tickets.'
  if (object.type !== 'sticky-note') return 'Nur Ideen können zu Tickets werden.'
}

export function canClaim(object: Ticket) {
  if (object.type !== 'ticket') return 'Das ist kein Ticket.'
  if (object.assigneeId) return 'Jemand anderes war schneller.'
}

// Giving a ticket back: whoever has it, or a lead who needs to reassign it.
export function canRelease(actor: Actor, object: Ticket) {
  if (object.type !== 'ticket') return 'Das ist kein Ticket.'
  if (object.assigneeId !== actor.id && actor.role !== 'lead') return 'Nur wer das Ticket hat, kann es abgeben.'
}

// Only the person working on a ticket knows when it is done.
export function canSetStatus(actor: Actor, object: Ticket, status: string) {
  if (!STATUSES.includes(status)) return 'Unbekannter Status.'
  if (object.type !== 'ticket') return 'Das ist kein Ticket.'
  if (object.assigneeId !== actor.id) return 'Nur wer das Ticket hat, ändert den Status.'
}

export function canSticker(object: Ticket, emoji: string) {
  if (!EMOJIS.includes(emoji)) return 'Diesen Sticker gibt es nicht.'
  if (object.type !== 'sticky-note' && object.type !== 'ticket') return 'Sticker gibt es nur auf Ideen und Tickets.'
}

// Ideas, texts and shapes belong to everyone; tickets are planned work, so only leads create or delete them.
export function canCreateOrDelete(actor: Actor, object: Pick<Ticket, 'type'>) {
  if (object.type === 'ticket' && actor.role !== 'lead') return 'Nur Leads legen Tickets an oder löschen sie.'
}
