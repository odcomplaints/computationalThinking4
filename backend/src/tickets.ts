import { Hono } from 'hono'
import type { Env } from './middleware.js'
import { listMyTickets } from './storage-tickets.js'

// REST route across all boards: "my tasks". Login is checked in index.ts (requireLogin);
// membership is part of the query, so only tickets on boards this person belongs to come back.
export const tickets = new Hono<Env>()

tickets.get('/mine', async c => c.json(await listMyTickets(c.get('user').id)))
