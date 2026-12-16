<script setup lang="ts">
import type { CanvasObjectEmits, TicketObject } from '~/types/canvas-object'

const props = defineProps<{ object: TicketObject; selected: boolean; editing: boolean }>()
const emit = defineEmits<CanvasObjectEmits>()

const { claim, release, setStatus } = useTickets()
const { myId, isLead, member } = useRole()

const assignee = computed(() => member(props.object.assigneeId))
const isMine = computed(() => !!myId.value && props.object.assigneeId === myId.value)
const status = computed(() => TICKET_STATUSES[props.object.status])

// Like a sticky note, the card grows downwards when its text needs more room.
function onOverflow(height: number) {
  const { x, y, width } = props.object
  emit('resize', { x, y, width, height })
}
</script>

<template>
  <CanvasObjectFrame
    :object="object"
    :selected="selected"
    :editing="editing"
    class="rounded-lg border border-l-8 bg-white shadow-md"
    :class="status.edge"
    @grab="(event, mode) => emit('grab', event, mode)"
    @edit="emit('edit')"
  >
    <!-- The padding keeps room for the status on top and the buttons at the bottom. -->
    <EditableText
      :text="object.text"
      :editing="editing"
      :font-size="object.fontSize"
      :bold="object.bold"
      class="px-4 pb-14 pt-10"
      @text="text => emit('text', text)"
      @edit-end="emit('editEnd')"
      @overflow="onOverflow"
    />
    <span class="absolute left-4 top-3 rounded-full px-2 py-0.5 text-xs font-medium" :class="status.badge">
      {{ status.label }}
    </span>

    <!-- Every button only sends a command; the card changes once the server agrees. -->
    <div class="absolute bottom-5 left-4 right-4 flex items-center gap-2 text-xs" @pointerdown.stop @dblclick.stop>
      <template v-if="assignee">
        <UserAvatar :name="assignee.name" :avatar-url="assignee.avatarUrl" class="shrink-0" />
        <span class="min-w-0 truncate">{{ isMine ? 'Du' : assignee.name }}</span>
      </template>
      <span class="ml-auto" />
      <button v-if="!object.assigneeId" class="rounded-md bg-neutral-900 px-2 py-1 font-medium text-white hover:bg-neutral-700" @click="claim(object.id)">
        Übernehmen
      </button>
      <button v-if="isMine && object.status === 'doing'" class="rounded-md bg-green-600 px-2 py-1 font-medium text-white hover:bg-green-700" @click="setStatus(object.id, 'done')">
        Fertig
      </button>
      <button v-if="isMine && object.status === 'done'" class="rounded-md border px-2 py-1 hover:bg-muted" @click="setStatus(object.id, 'doing')">
        Wieder öffnen
      </button>
      <button v-if="object.assigneeId && (isMine || isLead)" class="rounded-md border px-2 py-1 hover:bg-muted" @click="release(object.id)">
        Abgeben
      </button>
    </div>
    <StickerRow :object-id="object.id" :stickers="object.stickers" />
  </CanvasObjectFrame>
</template>
