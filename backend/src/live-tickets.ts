import { type Actor, canClaim, canPromote, canRelease, canSetStatus, canSticker } from './rules.js'
import { claimTicket, getObject, listStickers, promoteIdea, releaseTicket, setTicketStatus, STICKER_LIMIT, type Ticket, toggleSticker } from './storage-tickets.js'

// Commands of the idea pool that the server has to decide on, unlike moving or typing.
// The sender does NOT apply them right away (no optimistic update): only the server knows
// whether someone else was faster. It answers everyone with a normal update, or the sender with a rejection.
export type TicketCommand =
  | { type: 'promote'; id: string }
  | { type: 'claim'; id: string }
  | { type: 'release'; id: string }
  | { type: 'status'; id: string; status: 'doing' | 'done' }
  | { type: 'sticker'; id: string; emoji: string }

const TYPES = ['promote', 'claim', 'release', 'status', 'sticker']

export function isTicketCommand(command: { type: string; id?: unknown }): command is TicketCommand {
  return TYPES.includes(command.type) && typeof command.id === 'string'
}

type Changes = Record<string, unknown>
type Outcome = { changes: Changes } | { reason: string }

// One queue per board: these commands run one after another, never at the same time.
// Two clicks on "Übernehmen" in the same millisecond: the first wins, the second sees the result.
const queues = new Map<string, Promise<void>>()

function enqueue(boardId: string, task: () => Promise<void>) {
  const next = (queues.get(boardId) ?? Promise.resolve()).then(task).catch(error => console.error('Ticket command failed:', error))
  queues.set(boardId, next)
  next.then(() => queues.get(boardId) === next && queues.delete(boardId))
}

// Check the rule, then change the database. undefined from the database means the condition no longer held.
async function run(boardId: string, actor: Actor, command: TicketCommand, object: Ticket): Promise<Outcome> {
  const tooLate = { reason: 'Jemand anderes war schneller.' }
  if (command.type === 'promote') {
    const reason = canPromote(actor, object)
    if (reason) return { reason }
    return (await promoteIdea(boardId, object.id)) ? { changes: { type: 'ticket', status: 'open' } } : tooLate
  }
  if (command.type === 'claim') {
    const reason = canClaim(object)
    if (reason) return { reason }
    return (await claimTicket(boardId, object.id, actor.id)) ? { changes: { assigneeId: actor.id, status: 'doing' } } : tooLate
  }
  if (command.type === 'release') {
    const reason = canRelease(actor, object)
    if (reason) return { reason }
    return (await releaseTicket(boardId, object.id)) ? { changes: { assigneeId: null, status: 'open' } } : tooLate
  }
  if (command.type === 'status') {
    const reason = canSetStatus(actor, object, command.status)
    if (reason) return { reason }
    return (await setTicketStatus(boardId, object.id, command.status)) ? { changes: { status: command.status } } : tooLate
  }
  const reason = canSticker(object, command.emoji)
  if (reason) return { reason }
  if (!(await toggleSticker(boardId, object.id, actor.id, command.emoji))) return { reason: `Du hast schon alle ${STICKER_LIMIT} Sticker verteilt.` }
  return { changes: { stickers: await listStickers(object.id) } }
}

export function handleTicketCommand(
  boardId: string,
  actor: Actor,
  command: TicketCommand,
  toEveryone: (message: object) => void,
  reject: (id: string, reason: string) => void,
) {
  enqueue(boardId, async () => {
    const object = await getObject(boardId, command.id)
    if (!object) return reject(command.id, 'Das gibt es nicht mehr.')
    const outcome = await run(boardId, actor, command, object)
    if ('reason' in outcome) return reject(command.id, outcome.reason)
    toEveryone({ type: 'update', id: command.id, changes: outcome.changes })
  })
}
