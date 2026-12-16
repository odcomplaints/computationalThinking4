import { serve } from '@hono/node-server'
import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, FRONTEND_URL } from './auth.js'
import { boards } from './boards.js'
import { joinRoom } from './live.js'
import { requireLogin } from './middleware.js'

const PORT = 3001

const app = new Hono()
// The browser opens a WebSocket with a normal HTTP request (the handshake); this lets Hono answer it.
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app })

// The frontend runs on another port, so the browser needs permission to call this API.
// credentials: the browser may send the login cookies along.
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

app.get('/', c => c.json({ status: 'ok' }))
app.route('/auth', auth)

// One place, before all board routes: without a login, nothing gets through.
app.use('/boards/*', requireLogin)
// The live connection of a board. It sits under /boards/:id/, so the same middleware checks the
// handshake: only logged-in members get in. It needs upgradeWebSocket, so it is added here.
boards.get('/:id/live', upgradeWebSocket(c => joinRoom(c.req.param('id')!, c.get('user'))))
app.route('/boards', boards)

const server = serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
injectWebSocket(server)
