<script setup lang="ts">
import type { TicketObject, TicketStatus } from '~/types/canvas-object'
import { ListTodo as ListIcon } from '@lucide/vue'

// All tickets on this board at a glance, grouped by status. Read from the same board state
// as the canvas, so it updates live too. Clicking a ticket jumps to it on the canvas.
const emit = defineEmits<{ focus: [id: string] }>()
const { objects } = useBoard()
const { member, myId } = useRole()
const open = ref(false)

const groups = computed(() => {
  const tickets = objects.value.filter((object): object is TicketObject => object.type === 'ticket')
  return (Object.keys(TICKET_STATUSES) as TicketStatus[]).map(status => ({
    status,
    ...TICKET_STATUSES[status],
    tickets: tickets.filter(ticket => ticket.status === status),
  }))
})
const count = computed(() => groups.value.reduce((sum, group) => sum + group.tickets.length, 0))
</script>

<template>
  <div class="fixed left-6 top-20 w-72 rounded-xl border bg-white shadow-lg">
    <button class="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium" @click="open = !open">
      <ListIcon class="size-4" />
      Tickets
      <span class="ml-auto text-muted-foreground">{{ count }}</span>
    </button>
    <div v-if="open" class="max-h-[60vh] overflow-y-auto border-t px-3 pb-3">
      <section v-for="group in groups" :key="group.status" class="mt-3">
        <h3 class="mb-1 text-xs font-medium text-muted-foreground">
          {{ group.label }} · {{ group.tickets.length }}
        </h3>
        <button
          v-for="ticket in group.tickets"
          :key="ticket.id"
          class="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-muted"
          @click="emit('focus', ticket.id)"
        >
          <span class="truncate">{{ ticket.text || 'Ohne Titel' }}</span>
          <span v-if="ticket.assigneeId" class="ml-auto shrink-0 text-xs text-muted-foreground">
            {{ ticket.assigneeId === myId ? 'Du' : member(ticket.assigneeId)?.name }}
          </span>
        </button>
      </section>
    </div>
  </div>
</template>
