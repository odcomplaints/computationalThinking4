import { DUPLICATE_KEY, fromObjectRow, fromRow, type Role, supabase } from './storage.js'

// The database part of the idea pool: tickets, stickers and roles.
// Every change is one conditional update. The condition (e.g. "nobody has picked it yet")
// is checked by the database in the same step, so two people at once cannot both win.

export type Ticket = { id: string; type: string; status?: string; assigneeId?: string }
export type Sticker = { userId: string; emoji: string }

// How many stickers one person may give out on one board. Scarce votes are worth more.
export const STICKER_LIMIT = 5

export async function getObject(boardId: string, id: string) {
  const { data, error } = await supabase.from('objects').select('id, type, status, assignee_id').eq('id', id).eq('board_id', boardId).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? (fromRow(data) as Ticket) : undefined
}

// Changes an object only if it still matches the filter. Returns undefined if it did not.
async function updateIf(boardId: string, id: string, changes: Record<string, unknown>, filter: Record<string, unknown>) {
  let query = supabase.from('objects').update(changes).eq('id', id).eq('board_id', boardId)
  for (const [column, value] of Object.entries(filter)) query = value === null ? query.is(column, null) : query.eq(column, value)
  const { data, error } = await query.select().maybeSingle()
  if (error) throw new Error(error.message)
  return data ? fromObjectRow(data) : undefined
}

// Idea → ticket: same object, same id and position, only the type and a status are new.
export function promoteIdea(boardId: string, id: string) {
  return updateIf(boardId, id, { type: 'ticket', status: 'open' }, { type: 'sticky-note' })
}

// Only succeeds while nobody has picked the ticket. Whoever comes second gets undefined.
export function claimTicket(boardId: string, id: string, userId: string) {
  return updateIf(boardId, id, { assignee_id: userId, status: 'doing' }, { type: 'ticket', assignee_id: null })
}

export function releaseTicket(boardId: string, id: string) {
  return updateIf(boardId, id, { assignee_id: null, status: 'open' }, { type: 'ticket' })
}

export function setTicketStatus(boardId: string, id: string, status: 'doing' | 'done') {
  return updateIf(boardId, id, { status }, { type: 'ticket' })
}

export async function listStickers(objectId: string) {
  const { data, error } = await supabase.from('stickers').select('user_id, emoji').eq('object_id', objectId)
  if (error) throw new Error(error.message)
  return data.map(fromRow) as Sticker[]
}

async function countStickers(boardId: string, userId: string) {
  const { count, error } = await supabase.from('stickers').select('*', { count: 'exact', head: true }).eq('board_id', boardId).eq('user_id', userId)
  if (error) throw new Error(error.message)
  return count ?? 0
}

// Sticking the same emoji again takes it off. Returns false if the person has no stickers left.
export async function toggleSticker(boardId: string, objectId: string, userId: string, emoji: string) {
  const key = { object_id: objectId, user_id: userId, emoji }
  const { data: removed, error } = await supabase.from('stickers').delete().match(key).select()
  if (error) throw new Error(error.message)
  if (removed.length > 0) return true
  if ((await countStickers(boardId, userId)) >= STICKER_LIMIT) return false
  const { error: insertError } = await supabase.from('stickers').insert({ ...key, board_id: boardId })
  if (insertError && insertError.code !== DUPLICATE_KEY) throw new Error(insertError.message)
  return true
}

// All tickets someone has picked, across every board they are a member of.
export async function listMyTickets(userId: string) {
  const { data: memberships, error } = await supabase.from('board_members').select('board_id').eq('user_id', userId)
  if (error) throw new Error(error.message)
  const { data, error: ticketsError } = await supabase
    .from('objects')
    .select('id, text, status, board_id, board:boards(name)')
    .eq('type', 'ticket')
    .eq('assignee_id', userId)
    .in('board_id', memberships.map(membership => membership.board_id))
    .order('created_at')
  if (ticketsError) throw new Error(ticketsError.message)
  return data.map(({ board, board_id, ...row }) => ({ ...row, boardId: board_id, boardName: (board as unknown as { name: string }).name }))
}

// Returns false if this person is not a member of the board.
export async function setRole(boardId: string, userId: string, role: Role) {
  const { data, error } = await supabase.from('board_members').update({ role }).eq('board_id', boardId).eq('user_id', userId).select()
  if (error) throw new Error(error.message)
  return data.length > 0
}
