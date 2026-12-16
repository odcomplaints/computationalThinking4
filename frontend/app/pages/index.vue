<script setup lang="ts">
import type { Board } from '~/types/board'
import { Pencil as PencilIcon, Plus as PlusIcon, Trash2 as TrashIcon, UserPlus as UserPlusIcon } from '@lucide/vue'

// Overview of the boards of whoever is logged in: open, create, rename, share and delete them.
const { user, load: loadUser } = useAuth()
const { boards, load, addBoard, renameBoard, removeBoard, addMember } = useBoards()
await loadUser()
if (user.value) await load()

// Who is on which board changes all the time, so the list is reloaded every 10 s.
const reload = setInterval(() => user.value && load(), 10_000)
onUnmounted(() => clearInterval(reload))

async function onAdd() {
  const name = window.prompt('Wie soll das Board heißen?', 'Neues Board')
  if (name) await navigateTo(`/boards/${await addBoard(name)}`)
}

function onRename(board: Board) {
  const name = window.prompt('Neuer Name', board.name)
  if (name && name !== board.name) renameBoard(board.id, name)
}

const ADD_MEMBER_ERRORS: Record<number, string> = {
  404: 'Mit dieser Mail hat sich noch niemand angemeldet.',
  409: 'Diese Person ist schon Mitglied.',
}

async function onShare(board: Board) {
  const email = window.prompt(`Wen möchtest du zu „${board.name}“ hinzufügen? (E-Mail)`)
  if (!email) return
  try {
    await addMember(board.id, email)
  }
  catch (error) {
    const message = ADD_MEMBER_ERRORS[(error as { statusCode?: number }).statusCode ?? 0]
    if (!message) throw error
    window.alert(message)
  }
}

// Deleting a board also deletes every object on it, so ask first.
function onRemove(board: Board) {
  if (window.confirm(`„${board.name}“ und alles darauf löschen?`)) removeBoard(board.id)
}
</script>

<template>
  <main class="mx-auto max-w-5xl p-8">
    <div class="mb-8 flex items-center justify-between">
      <h1 class="text-2xl font-semibold">
        Boards
      </h1>
      <div class="flex items-center gap-4">
        <AuthStatus />
        <Button v-if="user" @click="onAdd">
          <PlusIcon />
          Neues Board
        </Button>
      </div>
    </div>

    <p v-if="!user" class="text-muted-foreground">
      Melde dich an, um deine Boards zu sehen.
    </p>

    <template v-else>
      <p v-if="!boards.length" class="text-muted-foreground">
        Noch keine Boards – leg das erste an.
      </p>

      <ul class="flex flex-col gap-3">
        <li
          v-for="board in boards"
          :key="board.id"
          class="group relative rounded-xl border bg-white shadow-sm transition-shadow hover:shadow-md"
        >
          <NuxtLink :to="`/boards/${board.id}`" class="flex items-center gap-4 py-4 pl-5 pr-32">
            <span class="truncate font-medium">{{ board.name }}</span>
            <span class="shrink-0 text-sm text-muted-foreground">{{ new Date(board.createdAt).toLocaleDateString('de-DE') }}</span>
            <span class="ml-auto flex shrink-0 -space-x-2">
              <!-- Green ring: has the board open right now. -->
              <MemberAvatar
                v-for="member in board.members"
                :key="member.id"
                :member="member"
                :ring="board.online.includes(member.id) ? '#22c55e' : 'white'"
              />
            </span>
          </NuxtLink>
          <div class="absolute right-3 top-1/2 flex -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <Button variant="ghost" size="icon-sm" aria-label="Add member" @click="onShare(board)">
              <UserPlusIcon />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Rename board" @click="onRename(board)">
              <PencilIcon />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Delete board" @click="onRemove(board)">
              <TrashIcon />
            </Button>
          </div>
        </li>
      </ul>
    </template>
  </main>
</template>
