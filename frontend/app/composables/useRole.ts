import type { Board } from '~/types/board'

// The board that is open right now, and what I may do on it.
// Only for showing the right buttons: the server checks every action again (backend/src/rules.ts).
export function useRole() {
  const board = useState<Board | null>('board', () => null)
  const { user } = useAuth()

  const myId = computed(() => user.value?.id)
  const isLead = computed(() => board.value?.members.find(member => member.id === myId.value)?.role === 'lead')

  function member(id: string | null | undefined) {
    return board.value?.members.find(member => member.id === id)
  }

  return { board, myId, isLead, member }
}
