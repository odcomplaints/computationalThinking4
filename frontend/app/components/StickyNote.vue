<script setup lang="ts">
import type { CanvasObjectEmits, StickyNoteObject } from '~/types/canvas-object'

const props = defineProps<{ object: StickyNoteObject; selected: boolean; editing: boolean }>()
const emit = defineEmits<CanvasObjectEmits>()

const { promote } = useTickets()
const { isLead } = useRole()

// A sticky note only grows downwards when its text needs more room.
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
    :class="STICKY_NOTE_COLORS[object.color]"
    class="shadow-md"
    @grab="(event, mode) => emit('grab', event, mode)"
    @edit="emit('edit')"
  >
    <EditableText
      :text="object.text"
      :editing="editing"
      :font-size="object.fontSize"
      :bold="object.bold"
      class="p-4"
      @text="text => emit('text', text)"
      @edit-end="emit('editEnd')"
      @overflow="onOverflow"
    />
    <StickerRow :object-id="object.id" :stickers="object.stickers" />
    <!-- Only leads see this; the server checks it again. -->
    <button
      v-if="selected && !editing && isLead"
      class="absolute -bottom-12 left-3 rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-white shadow-md hover:bg-neutral-700"
      @pointerdown.stop
      @click="promote(object.id)"
    >
      Zum Ticket machen
    </button>
  </CanvasObjectFrame>
</template>
