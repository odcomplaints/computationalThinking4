import type { LiveMessage, ObjectCommand, PresenceCommand, TicketCommand } from '~/types/live'

// The open connection to the current board. Only this file knows the WebSocket.
let socket: WebSocket | null = null

export function useLive() {
  // Same server, other protocol: http://localhost:3001 becomes ws://localhost:3001.
  const liveBase = useRuntimeConfig().public.apiBase.replace(/^http/, 'ws')

  // The handshake is a normal HTTP request, so the browser sends the login cookies along
  // and the backend checks login and membership before the connection opens.
  function connect(boardId: string, onMessage: (message: LiveMessage) => void) {
    disconnect()
    const opening = new WebSocket(`${liveBase}/boards/${boardId}/live`)
    opening.onmessage = event => onMessage(JSON.parse(event.data))
    socket = opening
    return new Promise<void>((resolve, reject) => {
      opening.onopen = () => resolve()
      opening.onerror = () => reject(new Error('Live connection failed'))
    })
  }

  function disconnect() {
    socket?.close()
    socket = null
  }

  // Unlike a request, there is no answer: the command is sent and that is it.
  function send(command: ObjectCommand | PresenceCommand | TicketCommand) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(command))
  }

  return { connect, disconnect, send }
}
