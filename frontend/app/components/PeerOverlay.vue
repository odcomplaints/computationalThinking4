<script setup lang="ts">
import type { BoardObject } from '~/types/canvas-object'

// What the others do, drawn into the canvas (canvas coordinates): a frame in their color around
// what they have selected, and their cursor with their name. Neither catches the mouse.
// Cursor and name are scaled back, so they keep their size at every zoom.
const props = defineProps<{ objects: readonly BoardObject[]; scale: number }>()
const { peers } = usePresence()

const selections = computed(() => peers.value.flatMap((peer) => {
  const object = props.objects.find(candidate => candidate.id === peer.selectedId)
  return object ? [{ peer, object }] : []
}))
</script>

<template>
  <div
    v-for="{ peer, object } in selections"
    :key="`selection-${peer.id}`"
    class="pointer-events-none absolute"
    :style="{
      left: `${object.x}px`, top: `${object.y}px`, width: `${object.width}px`, height: `${object.height}px`,
      outline: `${2 / scale}px solid ${peerColor(peer.id)}`,
    }"
  />
  <template v-for="peer in peers" :key="`cursor-${peer.id}`">
    <div
      v-if="peer.cursor"
      class="pointer-events-none absolute left-0 top-0 origin-top-left"
      :style="{ transform: `translate(${peer.cursor.x}px, ${peer.cursor.y}px) scale(${1 / scale})` }"
    >
      <svg width="16" height="20" viewBox="0 0 16 20" :fill="peerColor(peer.id)" stroke="white" stroke-width="1.5">
        <path d="M1 1 L1 16 L5 12 L8 19 L11 18 L8 11 L14 11 Z" />
      </svg>
      <span
        class="ml-3 whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium text-white"
        :style="{ backgroundColor: peerColor(peer.id) }"
      >{{ peer.user.name }}</span>
    </div>
  </template>
</template>
