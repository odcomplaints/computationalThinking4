<script setup lang="ts">
import type { Board } from '~/types/board'
import { Pencil as PencilIcon, Plus as PlusIcon, Trash2 as TrashIcon, UserPlus as UserPlusIcon } from '@lucide/vue'

// Overview of the signed-in user's boards: open, create, rename, delete them and add members.
const { user, ready, signIn, signOut } = useAuth()
const { boards, load, addBoard, renameBoard, removeBoard, addMember } = useBoards()
await ready
// Only by id, because refreshing the token replaces the user object without a new sign-in.
watch(() => user.value?.id, id => id && load(), { immediate: true })

async function onAdd() {
  const name = window.prompt('Wie soll das Board heißen?', 'Neues Board')
  if (name) await navigateTo(`/boards/${await addBoard(name)}`)
}

function onRename(board: Board) {
  const name = window.prompt('Neuer Name', board.name)
  if (name && name !== board.name) renameBoard(board.id, name)
}

// Deleting a board also deletes every object on it, so ask first.
function onRemove(board: Board) {
  if (window.confirm(`„${board.name}“ und alles darauf löschen?`)) removeBoard(board.id)
}

// Only people who signed in once can be found by their email.
async function onAddMember(board: Board) {
  const email = window.prompt(`Wen möchtest du zu „${board.name}“ hinzufügen? (E-Mail)`)
  if (!email) return
  try {
    await addMember(board.id, email)
  }
  catch (error) {
    if ((error as { statusCode?: number }).statusCode !== 404) throw error
    window.alert(`${email} hat sich noch nie angemeldet.`)
  }
}
</script>

<template>
  <main v-if="!user" class="flex min-h-screen items-center justify-center">
    <Button @click="signIn">
      Mit Google anmelden
    </Button>
  </main>

  <main v-else class="mx-auto max-w-5xl p-8">
    <div class="mb-8 flex items-center justify-between">
      <h1 class="text-2xl font-semibold">
        Boards
      </h1>
      <div class="flex gap-2">
        <Button variant="outline" @click="signOut">
          Abmelden ({{ user.email }})
        </Button>
        <Button @click="onAdd">
          <PlusIcon />
          Neues Board
        </Button>
      </div>
    </div>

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
            <MemberAvatar v-for="member in board.members" :key="member.id" :member="member" />
          </span>
        </NuxtLink>
        <div class="absolute right-3 top-1/2 flex -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <Button variant="ghost" size="icon-sm" aria-label="Add member" @click="onAddMember(board)">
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
  </main>
</template>
