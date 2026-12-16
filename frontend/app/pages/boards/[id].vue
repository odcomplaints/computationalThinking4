<script setup lang="ts">
import type { Component } from 'vue'
import type { BoardObject, GestureMode, ObjectTemplate, Rect } from '~/types/canvas-object'
import type { Viewport } from '~/types/live'
import { House as HouseIcon } from '@lucide/vue'
import { CircleShape, PlainText, StickyNote, TicketCard } from '#components'

// Which component renders which variant of canvas object.
const VARIANTS: Record<BoardObject['type'], Component> = {
  'sticky-note': StickyNote,
  'text': PlainText,
  'circle': CircleShape,
  'ticket': TicketCard,
}

const { objects, load, close, addObject, resizeObject, updateText, updateStyle } = useBoard()
const { peers, followingId, sendCursor, hideCursor, sendViewport, sendSelection, follow } = usePresence()
const board = await useBoards().getBoard(useRoute().params.id as string)
// Members and their roles, for the buttons on ideas and tickets (useRole).
useRole().board.value = board ?? null
if (board) await load(board.id)
onBeforeUnmount(close)

// Local UI state of this user; it is not part of the shared board state.
const scale = ref(1)
const offset = ref({ x: 0, y: 0 })
const selectedId = ref<string | null>(null)
const editingId = ref<string | null>(null)

const gesture = useObjectGesture(scale)
useShortcuts(selectedId, editingId)

const selectedObject = computed(() => objects.value.find(object => object.id === selectedId.value))

// The context bar lives in screen space, centered above the selected object.
const contextBarPosition = computed(() => {
  const object = selectedObject.value
  if (!object) return {}
  const left = offset.value.x + (object.x + object.width / 2) * scale.value
  const top = offset.value.y + object.y * scale.value - 12
  return { left: `${left}px`, top: `${top}px` }
})

// What someone else has selected is theirs for now: I can neither select, move nor edit it.
// Only the look is locked; the server does not check it (two could select at the same moment).
const lockedIds = computed(() => new Set(Object.values(peers.value).map(peer => peer.selectedId)))

function onGrab(object: BoardObject, event: PointerEvent, mode: GestureMode) {
  if (lockedIds.value.has(object.id)) return
  selectedId.value = object.id
  if (editingId.value !== object.id) gesture.start(event, object, mode)
}

// New objects appear in the middle of the visible area and open straight into editing if they have text.
function onAdd(template: ObjectTemplate) {
  const centerX = (window.innerWidth / 2 - offset.value.x) / scale.value
  const centerY = (window.innerHeight / 2 - offset.value.y) / scale.value
  const id = addObject(template, centerX, centerY)
  onEdit(objects.value.find(object => object.id === id)!)
}

// The others need canvas coordinates: on their screen the board is panned and zoomed differently.
function onPointerMove(event: PointerEvent) {
  sendCursor((event.clientX - offset.value.x) / scale.value, (event.clientY - offset.value.y) / scale.value)
}

// When my pointer leaves the window, the others should not see it frozen at the edge.
onMounted(() => document.documentElement.addEventListener('pointerleave', hideCursor))
onBeforeUnmount(() => document.documentElement.removeEventListener('pointerleave', hideCursor))

// What I see, as the canvas point in the middle of the window and the zoom. Others can follow it.
function myViewport(): Viewport {
  const x = (window.innerWidth / 2 - offset.value.x) / scale.value
  const y = (window.innerHeight / 2 - offset.value.y) / scale.value
  return { x, y, scale: scale.value }
}
watch([offset, scale], () => sendViewport(myViewport()), { immediate: true })

// The others see what I have selected, in my color.
watch(selectedId, id => sendSelection(id))

// Following someone: their middle becomes my middle, their zoom my zoom.
// Panning or zooming myself stops it (see the template).
// If I already see (almost) the same, nothing changes and nothing is sent. Otherwise two windows
// that follow each other would send their view back and forth forever, off by rounding errors.
const followedViewport = computed(() => (followingId.value ? peers.value[followingId.value]?.viewport : undefined))
watch(followedViewport, (viewport) => {
  const mine = myViewport()
  if (!viewport || (Math.abs(viewport.x - mine.x) < 0.5 && Math.abs(viewport.y - mine.y) < 0.5 && viewport.scale === mine.scale)) return
  scale.value = viewport.scale
  offset.value = { x: window.innerWidth / 2 - viewport.x * viewport.scale, y: window.innerHeight / 2 - viewport.y * viewport.scale }
})

// From the ticket list: move the canvas so the ticket sits in the middle, and select it.
function onFocus(id: string) {
  const object = objects.value.find(candidate => candidate.id === id)
  if (!object) return
  follow(null)
  offset.value = {
    x: window.innerWidth / 2 - (object.x + object.width / 2) * scale.value,
    y: window.innerHeight / 2 - (object.y + object.height / 2) * scale.value,
  }
  selectedId.value = id
}

function onEdit(object: BoardObject) {
  if (lockedIds.value.has(object.id)) return
  selectedId.value = object.id
  if ('text' in object) editingId.value = object.id
}
</script>

<template>
  <div v-if="!board" class="flex h-screen flex-col items-center justify-center gap-4">
    <p>Dieses Board gibt es nicht, oder du bist kein Mitglied.</p>
    <Button as-child variant="outline">
      <NuxtLink to="/">Zur Übersicht</NuxtLink>
    </Button>
  </div>
  <div v-else @pointermove="onPointerMove">
    <InfiniteCanvas v-model:scale="scale" v-model:offset="offset" @pointerdown="selectedId = null; follow(null)" @wheel="follow(null)">
      <component
        :is="VARIANTS[object.type]"
        v-for="object in objects"
        :key="object.id"
        :object="object"
        :selected="object.id === selectedId"
        :editing="object.id === editingId"
        @grab="(event: PointerEvent, mode: GestureMode) => onGrab(object, event, mode)"
        @edit="onEdit(object)"
        @edit-end="editingId = null"
        @text="(text: string) => updateText(object.id, text)"
        @resize="(rect: Rect) => resizeObject(object.id, rect)"
      />
      <RemoteSelections />
      <RemoteCursors :scale="scale" />
    </InfiniteCanvas>
    <ObjectContextBar
      v-if="selectedObject"
      :object="selectedObject"
      :style="contextBarPosition"
      @change="changes => updateStyle(selectedObject!.id, changes)"
    />
    <ObjectToolbar @add="onAdd" />
    <PresenceBar />
    <TicketPanel @focus="onFocus" />
    <NoticeToast />
    <NuxtLink
      to="/"
      aria-label="Back to all boards"
      class="fixed left-6 top-6 flex size-10 items-center justify-center rounded-xl border bg-white shadow-lg hover:bg-muted"
    >
      <HouseIcon class="size-5" />
    </NuxtLink>
  </div>
</template>
