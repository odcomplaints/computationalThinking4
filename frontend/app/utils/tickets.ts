import type { TicketStatus } from '~/types/canvas-object'

// How each ticket status looks: a label and Tailwind classes for the badge and the card's edge.
export const TICKET_STATUSES: Record<TicketStatus, { label: string; badge: string; edge: string }> = {
  open: { label: 'Offen', badge: 'bg-neutral-100 text-neutral-700', edge: 'border-l-neutral-300' },
  doing: { label: 'In Arbeit', badge: 'bg-amber-100 text-amber-800', edge: 'border-l-amber-400' },
  done: { label: 'Fertig', badge: 'bg-green-100 text-green-800', edge: 'border-l-green-500' },
}

// The stickers on offer. The server only accepts these (see backend/src/rules.ts).
export const STICKER_EMOJIS = ['👍', '❤️', '🔥'] as const
