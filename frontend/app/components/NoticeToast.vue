<script setup lang="ts">
// Shows why the server rejected something, e.g. "Jemand anderes war schneller.", and hides it again.
const { notice } = useBoard()
const HIDE_AFTER = 4000

let timer: ReturnType<typeof setTimeout> | undefined
watch(notice, (text) => {
  clearTimeout(timer)
  if (text) timer = setTimeout(() => (notice.value = null), HIDE_AFTER)
})
</script>

<template>
  <div
    v-if="notice"
    class="fixed left-1/2 top-6 z-20 -translate-x-1/2 rounded-xl bg-neutral-900 px-4 py-2 text-sm text-white shadow-lg"
    role="status"
  >
    {{ notice }}
  </div>
</template>
