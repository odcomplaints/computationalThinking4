<script setup lang="ts">
import type { Board, Member } from '~/types/board'
import { ListTodo as ListIcon, Pencil as PencilIcon, Plus as PlusIcon, Trash2 as TrashIcon, UserPlus as UserPlusIcon } from '@lucide/vue'

// Overview of the boards of whoever is logged in: open, create, rename, share and delete them.
const { user, load: loadUser } = useAuth()
const { boards, load, addBoard, renameBoard, removeBoard, addMember } = useBoards()
await loadUser()
if (user.value) await load()

// Who is on which board changes all the time, but nothing here has to be instant.
// Asking again every few seconds (polling) is enough; no live connection needed.
const POLL_INTERVAL = 10_000
if (user.value) {
  const timer = setInterval(load, POLL_INTERVAL)
  onBeforeUnmount(() => clearInterval(timer))
}

// Only leads may share, rename or delete a board. The backend checks it too (requireLead).
function isLead(board: Board) {
  return board.members.some(member => member.id === user.value?.id && member.role === 'lead')
}

function isLive(live: readonly Member[] | undefined, memberId: string) {
  return live?.some(member => member.id === memberId)
}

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
        <Button v-if="user" as-child variant="outline">
          <NuxtLink to="/tasks">
            <ListIcon />
            Meine Aufgaben
          </NuxtLink>
        </Button>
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
            <span v-if="isLead(board)" class="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-xs">Lead</span>
            <span class="shrink-0 text-sm text-muted-foreground">{{ new Date(board.createdAt).toLocaleDateString('de-DE') }}</span>
            <span class="ml-auto flex shrink-0 -space-x-2">
              <template v-for="member in board.members" :key="member.id">
                <img v-if="member.avatarUrl" referrerpolicy="no-referrer" :src="member.avatarUrl" :alt="member.name" :title="isLive(board.live, member.id) ? `${member.name} (gerade im Board)` : member.name" class="size-7 rounded-full ring-2" :class="isLive(board.live, member.id) ? 'ring-green-500' : 'ring-white'">
                <span v-else :title="isLive(board.live, member.id) ? `${member.name} (gerade im Board)` : member.name" class="flex size-7 items-center justify-center rounded-full bg-muted text-xs ring-2" :class="isLive(board.live, member.id) ? 'ring-green-500' : 'ring-white'">{{ member.name[0] }}</span>
              </template>
            </span>
          </NuxtLink>
          <div v-if="isLead(board)" class="absolute right-3 top-1/2 flex -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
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
