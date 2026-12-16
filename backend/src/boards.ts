import { Hono } from 'hono'
import { onlineUserIds } from './live.js'
import { type Env, requireBoardMember } from './middleware.js'
import { addMember, deleteBoard, findProfileByEmail, getBoard, insertBoard, listBoards, listObjects, renameBoard } from './storage.js'

// REST routes for the boards and for loading the objects on one board.
// Objects are changed through the live connection (live.ts), not through REST.
// Who is logged in is already checked in index.ts (requireLogin).
export const boards = new Hono<Env>()

// Every route with a board id is only for members of that board.
boards.use('/:id/*', requireBoardMember)

// online: who has the board open right now, for the green ring in the overview.
boards.get('/', async (c) => {
  const list = await listBoards(c.get('user').id)
  return c.json(list.map(board => ({ ...board, online: onlineUserIds(board.id) })))
})

boards.post('/', async (c) => {
  const { id, name } = await c.req.json()
  if (typeof id !== 'string' || typeof name !== 'string') return c.json({ error: 'Board needs an id and a name' }, 400)
  const board = await insertBoard({ id, name }, c.get('user').id)
  if (!board) return c.json({ error: 'A board with this id already exists' }, 409)
  return c.json(board, 201)
})

// Adds someone to a board by email. They must have logged in once, so we know them.
boards.post('/:id/members', async (c) => {
  const boardId = c.req.param('id')
  const { email } = await c.req.json()
  if (typeof email !== 'string') return c.json({ error: 'Member needs an email' }, 400)
  if (!(await getBoard(boardId))) return c.json({ error: 'Board not found' }, 404)
  const profile = await findProfileByEmail(email.trim().toLowerCase())
  if (!profile) return c.json({ error: 'Nobody with this email has logged in yet' }, 404)
  if (!(await addMember(boardId, profile.id))) return c.json({ error: 'Already a member' }, 409)
  return c.json({ id: profile.id, name: profile.name, avatarUrl: profile.avatarUrl }, 201)
})

boards.get('/:id', async (c) => {
  const board = await getBoard(c.req.param('id'))
  if (!board) return c.json({ error: 'Board not found' }, 404)
  return c.json(board)
})

boards.patch('/:id', async (c) => {
  const { name } = await c.req.json()
  if (typeof name !== 'string') return c.json({ error: 'Board needs a name' }, 400)
  const board = await renameBoard(c.req.param('id'), name)
  if (!board) return c.json({ error: 'Board not found' }, 404)
  return c.json(board)
})

boards.delete('/:id', async (c) => {
  const deleted = await deleteBoard(c.req.param('id'))
  if (!deleted) return c.json({ error: 'Board not found' }, 404)
  return c.body(null, 204)
})

boards.get('/:id/objects', async (c) => {
  const boardId = c.req.param('id')
  if (!(await getBoard(boardId))) return c.json({ error: 'Board not found' }, 404)
  return c.json(await listObjects(boardId))
})
