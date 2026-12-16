import { Hono } from 'hono'
import { liveMembers } from './live.js'
import { type Env, requireBoardMember, requireLead } from './middleware.js'
import { setRole } from './storage-tickets.js'
import { addMember, deleteBoard, findProfileByEmail, getBoard, insertBoard, listBoards, listObjects, renameBoard } from './storage.js'

// REST routes for the boards and for loading the objects on one board.
// Changing objects goes through the live connection (see live.ts).
// Who is logged in is already checked in index.ts (requireLogin).
export const boards = new Hono<Env>()

// Every route with a board id is only for members of that board.
// Routes that manage the board itself also need requireLead.
boards.use('/:id/*', requireBoardMember)

// With everyone who has the board open right now; that is only known here, not in the database.
boards.get('/', async (c) => {
  const list = await listBoards(c.get('user').id)
  return c.json(list.map(board => ({ ...board, live: liveMembers(board.id) })))
})

boards.post('/', async (c) => {
  const { id, name } = await c.req.json()
  if (typeof id !== 'string' || typeof name !== 'string') return c.json({ error: 'Board needs an id and a name' }, 400)
  const board = await insertBoard({ id, name }, c.get('user').id)
  if (!board) return c.json({ error: 'A board with this id already exists' }, 409)
  return c.json(board, 201)
})

// Adds someone to a board by email. They must have logged in once, so we know them.
boards.post('/:id/members', requireLead, async (c) => {
  const boardId = c.req.param('id')
  const { email } = await c.req.json()
  if (typeof email !== 'string') return c.json({ error: 'Member needs an email' }, 400)
  if (!(await getBoard(boardId))) return c.json({ error: 'Board not found' }, 404)
  const profile = await findProfileByEmail(email.trim().toLowerCase())
  if (!profile) return c.json({ error: 'Nobody with this email has logged in yet' }, 404)
  if (!(await addMember(boardId, profile.id))) return c.json({ error: 'Already a member' }, 409)
  return c.json({ id: profile.id, name: profile.name, avatarUrl: profile.avatarUrl, role: 'member' }, 201)
})

// Makes someone lead or member. A lead cannot demote themselves, so a board never loses its last lead.
boards.patch('/:id/members/:userId', requireLead, async (c) => {
  const userId = c.req.param('userId')
  const { role } = await c.req.json()
  if (role !== 'lead' && role !== 'member') return c.json({ error: 'Role must be lead or member' }, 400)
  if (userId === c.get('user').id) return c.json({ error: 'You cannot change your own role' }, 400)
  if (!(await setRole(c.req.param('id'), userId, role))) return c.json({ error: 'Member not found' }, 404)
  return c.json({ userId, role })
})

boards.get('/:id', async (c) => {
  const board = await getBoard(c.req.param('id'))
  if (!board) return c.json({ error: 'Board not found' }, 404)
  return c.json(board)
})

boards.patch('/:id', requireLead, async (c) => {
  const { name } = await c.req.json()
  if (typeof name !== 'string') return c.json({ error: 'Board needs a name' }, 400)
  const board = await renameBoard(c.req.param('id'), name)
  if (!board) return c.json({ error: 'Board not found' }, 404)
  return c.json(board)
})

boards.delete('/:id', requireLead, async (c) => {
  const deleted = await deleteBoard(c.req.param('id'))
  if (!deleted) return c.json({ error: 'Board not found' }, 404)
  return c.body(null, 204)
})

boards.get('/:id/objects', async (c) => {
  const boardId = c.req.param('id')
  if (!(await getBoard(boardId))) return c.json({ error: 'Board not found' }, 404)
  return c.json(await listObjects(boardId))
})
