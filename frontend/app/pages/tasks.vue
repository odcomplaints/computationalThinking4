<script setup lang="ts">
import type { TicketStatus } from '~/types/canvas-object'
import { ArrowLeft as ArrowLeftIcon } from '@lucide/vue'

// "Meine Aufgaben": every ticket I picked, across all my boards. A plain REST request
// (GET /tickets/mine); nothing here has to be live, the list is loaded when the page opens.
type MyTicket = { id: string; text: string | null; status: TicketStatus; boardId: string; boardName: string }

const api = $fetch.create({ baseURL: useRuntimeConfig().public.apiBase, credentials: 'include' })
const tickets = await api<MyTicket[]>('/tickets/mine')
const open = tickets.filter(ticket => ticket.status !== 'done')
const done = tickets.filter(ticket => ticket.status === 'done')
</script>

<template>
  <main class="mx-auto max-w-3xl p-8">
    <NuxtLink to="/" class="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeftIcon class="size-4" />
      Zurück zu den Boards
    </NuxtLink>
    <h1 class="mb-8 text-2xl font-semibold">
      Meine Aufgaben
    </h1>
    <p v-if="!tickets.length" class="text-muted-foreground">
      Du hast noch kein Ticket übernommen.
    </p>
    <section v-for="[title, list] in [['Zu tun', open], ['Erledigt', done]] as const" :key="title" class="mb-8">
      <h2 v-if="list.length" class="mb-3 text-sm font-medium text-muted-foreground">
        {{ title }} · {{ list.length }}
      </h2>
      <ul class="flex flex-col gap-2">
        <li v-for="ticket in list" :key="ticket.id">
          <NuxtLink :to="`/boards/${ticket.boardId}`" class="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-sm hover:shadow-md">
            <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="TICKET_STATUSES[ticket.status].badge">
              {{ TICKET_STATUSES[ticket.status].label }}
            </span>
            <span class="truncate font-medium">{{ ticket.text || 'Ohne Titel' }}</span>
            <span class="ml-auto shrink-0 text-sm text-muted-foreground">{{ ticket.boardName }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </main>
</template>
