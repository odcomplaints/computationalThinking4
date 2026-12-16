import { createMiddleware } from 'hono/factory'
import { currentUser } from './auth.js'
import { getRole, type Member, type Role } from './storage.js'

// Middleware runs before the route. It either stops the request with an error,
// or lets it through with next(). What it found out is stored on the context (c.set).
export type Env = { Variables: { user: Member; role: Role } }

// Authentication: who are you? Without a login, no board or object route runs.
export const requireLogin = createMiddleware<Env>(async (c, next) => {
  const user = await currentUser(c)
  if (!user) return c.json({ error: 'Not logged in' }, 401)
  c.set('user', user)
  await next()
})

// Authorization: may you touch this board? Only its members may.
// 404 instead of 403: someone who is not a member does not even learn that the board exists.
// The role comes along, so later checks (requireLead, rules.ts) do not have to ask the database again.
export const requireBoardMember = createMiddleware<Env>(async (c, next) => {
  const role = await getRole(c.req.param('id')!, c.get('user').id)
  if (!role) return c.json({ error: 'Board not found' }, 404)
  c.set('role', role)
  await next()
})

// Authorization, second level: only a lead may manage the board itself.
// Runs after requireBoardMember. 403 here: a member already knows the board exists.
export const requireLead = createMiddleware<Env>(async (c, next) => {
  if (c.get('role') !== 'lead') return c.json({ error: 'Only leads may do this' }, 403)
  await next()
})
