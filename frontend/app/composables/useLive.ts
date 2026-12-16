import type { Command } from '~/types/command'
import type { Presence, PresenceMessage } from '~/types/presence'

// The live connection to the board that is open. This is the only place that knows about
// the WebSocket; everything else only sends and receives commands.
// The browser sends the login cookies with the handshake, so the backend knows who connects.
let socket: WebSocket | undefined

export function useLive() {
  const { apiBase } = useRuntimeConfig().public

  function connect(boardId: string, onMessage: (message: Command | PresenceMessage) => void) {
    disconnect()
    const url = new URL(`/boards/${boardId}/live`, apiBase)
    url.protocol = url.protocol.replace('http', 'ws')
    socket = new WebSocket(url)
    socket.addEventListener('message', event => onMessage(JSON.parse(event.data)))
  }

  // Messages from the first moments, while the connection is still opening, wait for it.
  function send(data: Command | { type: 'presence'; changes: Presence }) {
    const open = socket
    const message = JSON.stringify(data)
    if (open?.readyState === WebSocket.CONNECTING) open.addEventListener('open', () => open.send(message), { once: true })
    else open?.send(message)
  }

  function disconnect() {
    socket?.close()
    socket = undefined
  }

  return { connect, send, disconnect }
}
