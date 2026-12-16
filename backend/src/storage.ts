import { createClient } from '@supabase/supabase-js'

// The backend treats objects as plain JSON; it only relies on every object having an id.
export type BoardObject = { id: string } & Record<string, unknown>
export type Role = 'lead' | 'member'
export type Member = { id: string; name: string; avatarUrl?: string }
export type BoardMember = Member & { role: Role }
export type Board = { id: string; name: string; createdAt: string; members: BoardMember[] }
export type Profile = Member & { email: string }

// This module is the only place that knows about the database.
// The secret key stays in the backend; it must never reach the browser.
export const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!)

// Postgres reports this code when a primary key already exists.
export const DUPLICATE_KEY = '23505'

// Field names the frontend uses that are named differently in the tables.
const COLUMNS: Record<string, string> = {
  fontSize: 'font_size',
  createdAt: 'created_at',
  avatarUrl: 'avatar_url',
  assigneeId: 'assignee_id',
  userId: 'user_id',
}
const FIELDS = Object.fromEntries(Object.entries(COLUMNS).map(([field, column]) => [column, field]))

export function toRow(object: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [COLUMNS[key] ?? key, value]))
}

// Columns a variant does not have are empty (null) in the table; the frontend expects them to be missing.
export function fromRow(row: Record<string, unknown>) {
  const fields = Object.entries(row).filter(([, value]) => value !== null)
  return Object.fromEntries(fields.map(([key, value]) => [FIELDS[key] ?? key, value]))
}

// The frontend already knows which board an object belongs to and draws them in list order.
// Stickers come from their own table; they are only there if the query joined them.
export function fromObjectRow({ board_id, created_at, stickers, ...row }: Record<string, unknown>) {
  const object = fromRow(row) as BoardObject
  if (Array.isArray(stickers)) object.stickers = stickers.map(fromRow)
  return object
}

// Every login updates the profile, so name and picture stay current.
export async function saveProfile(profile: Profile) {
  const { error } = await supabase.from('profiles').upsert(toRow(profile))
  if (error) throw new Error(error.message)
}

export async function findProfileByEmail(email: string) {
  const { data, error } = await supabase.from('profiles').select().eq('email', email).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? (fromRow(data) as Profile) : undefined
}

// The members come along through board_members, the table between boards and profiles.
// The role is stored on the membership, not on the profile: one person can lead one board and join another.
const BOARD_WITH_MEMBERS = '*, members:board_members(role, profile:profiles(id, name, avatar_url))'

function toBoard({ members, ...row }: Record<string, unknown>) {
  const list = (members as { role: Role; profile: Record<string, unknown> }[]).map(({ role, profile }) => ({ ...fromRow(profile), role }))
  return { ...fromRow(row), members: list } as Board
}

// Only the boards this user is a member of.
export async function listBoards(userId: string) {
  const { data: memberships, error } = await supabase.from('board_members').select('board_id').eq('user_id', userId)
  if (error) throw new Error(error.message)
  const { data, error: boardsError } = await supabase
    .from('boards')
    .select(BOARD_WITH_MEMBERS)
    .in('id', memberships.map(membership => membership.board_id))
    .order('created_at', { ascending: false })
  if (boardsError) throw new Error(boardsError.message)
  return data.map(toBoard)
}

export async function getBoard(id: string) {
  const { data, error } = await supabase.from('boards').select(BOARD_WITH_MEMBERS).eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toBoard(data) : undefined
}

// Returns undefined if a board with this id already exists. Whoever creates it is its first member, and its lead.
export async function insertBoard(board: Pick<Board, 'id' | 'name'>, userId: string) {
  const { error } = await supabase.from('boards').insert(board)
  if (error?.code === DUPLICATE_KEY) return undefined
  if (error) throw new Error(error.message)
  await addMember(board.id, userId, 'lead')
  return getBoard(board.id)
}

// Returns false if the user already is a member.
export async function addMember(boardId: string, userId: string, role: Role = 'member') {
  const { error } = await supabase.from('board_members').insert({ board_id: boardId, user_id: userId, role })
  if (error?.code === DUPLICATE_KEY) return false
  if (error) throw new Error(error.message)
  return true
}

export async function renameBoard(id: string, name: string) {
  const { data, error } = await supabase.from('boards').update({ name }).eq('id', id).select(BOARD_WITH_MEMBERS).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toBoard(data) : undefined
}

// The database deletes the objects on the board as well (on delete cascade).
export async function deleteBoard(id: string) {
  const { data, error } = await supabase.from('boards').delete().eq('id', id).select()
  if (error) throw new Error(error.message)
  return data.length > 0
}

export async function listObjects(boardId: string) {
  // Oldest first, so newer objects are drawn on top.
  const { data, error } = await supabase.from('objects').select('*, stickers(user_id, emoji)').eq('board_id', boardId).order('created_at')
  if (error) throw new Error(error.message)
  return data.map(fromObjectRow)
}

// Returns undefined if an object with this id already exists.
export async function insertObject(boardId: string, object: BoardObject) {
  const { data, error } = await supabase.from('objects').insert({ ...toRow(object), board_id: boardId }).select().single()
  if (error?.code === DUPLICATE_KEY) return undefined
  if (error) throw new Error(error.message)
  return fromObjectRow(data)
}

// The board id belongs in the filter: otherwise a member of one board could change objects of another by their id.
export async function updateObject(boardId: string, id: string, { id: _ignored, ...changes }: Record<string, unknown>) {
  const { data, error } = await supabase.from('objects').update(toRow(changes)).eq('id', id).eq('board_id', boardId).select().maybeSingle()
  if (error) throw new Error(error.message)
  return data ? fromObjectRow(data) : undefined
}

export async function deleteObject(boardId: string, id: string) {
  const { data, error } = await supabase.from('objects').delete().eq('id', id).eq('board_id', boardId).select()
  if (error) throw new Error(error.message)
  return data.length > 0
}

// The role of this user on this board, or undefined if they are not a member.
export async function getRole(boardId: string, userId: string) {
  const { data, error } = await supabase.from('board_members').select('role').eq('board_id', boardId).eq('user_id', userId).maybeSingle()
  if (error) throw new Error(error.message)
  return data?.role as Role | undefined
}
