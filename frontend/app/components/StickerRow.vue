<script setup lang="ts">
import type { Sticker } from '~/types/canvas-object'

// The votes on an idea or ticket, hanging off its bottom edge. Click to stick, click again to take it off.
// pointerdown.stop: clicking a sticker must not start dragging the object underneath.
const props = defineProps<{ objectId: string; stickers?: readonly Sticker[] }>()
const { toggleSticker } = useTickets()
const { myId } = useRole()

const counts = computed(() => STICKER_EMOJIS.map(emoji => ({
  emoji,
  count: props.stickers?.filter(sticker => sticker.emoji === emoji).length ?? 0,
  mine: props.stickers?.some(sticker => sticker.emoji === emoji && sticker.userId === myId.value) ?? false,
})))
</script>

<template>
  <div class="absolute -bottom-4 left-3 flex gap-1" @pointerdown.stop @dblclick.stop>
    <button
      v-for="{ emoji, count, mine } in counts"
      :key="emoji"
      class="flex h-7 items-center gap-1 rounded-full border bg-white px-2 text-xs shadow-sm transition hover:scale-110"
      :class="[mine ? 'border-blue-400 bg-blue-50' : '', count ? '' : 'opacity-40 hover:opacity-100']"
      :title="mine ? 'Sticker wieder abziehen' : 'Sticker vergeben'"
      @click="toggleSticker(objectId, emoji)"
    >
      <span>{{ emoji }}</span>
      <span v-if="count" class="font-medium">{{ count }}</span>
    </button>
  </div>
</template>
