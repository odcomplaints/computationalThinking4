import type { Peer, Presence, PresenceMessage } from '~/types/presence'

// The others on the open board, and whom this user follows.
// What arrives from the server comes in through receive; what this user does goes out through share.
export function usePresence() {
  const live = useLive()
  const peers = useState<Peer[]>('peers', () => [])
  const followingId = useState<string | null>('followingId', () => null)

  function receive(message: PresenceMessage) {
    if (message.type === 'welcome') peers.value = message.peers
    if (message.type === 'join') peers.value = [...peers.value, message.peer]
    if (message.type === 'leave') peers.value = peers.value.filter(peer => peer.id !== message.id)
    if (message.type === 'presence') {
      peers.value = peers.value.map(peer => (peer.id === message.id ? { ...peer, ...message.changes } : peer))
    }
  }

  function share(changes: Presence) {
    live.send({ type: 'presence', changes })
  }

  function clear() {
    peers.value = []
    followingId.value = null
  }

  // An object someone else has selected is locked: only they may change it.
  function selectedBy(objectId: string) {
    return peers.value.find(peer => peer.selectedId === objectId)
  }

  // Undefined once the followed peer has left.
  const followed = computed(() => peers.value.find(peer => peer.id === followingId.value))

  return { peers: readonly(peers), followingId, followed, receive, share, clear, selectedBy }
}
