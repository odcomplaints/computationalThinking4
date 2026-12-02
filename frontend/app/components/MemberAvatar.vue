<script setup lang="ts">
import type { Member } from '~/types/board'

// A member's Google picture, or the first letter of their name if there is none.
defineProps<{ member: Member }>()
</script>

<template>
  <img
    v-if="member.avatarUrl"
    :src="member.avatarUrl"
    :alt="member.name"
    :title="member.name"
    referrerpolicy="no-referrer"
    class="size-7 rounded-full border-2 border-white"
  >
  <span
    v-else
    :title="member.name"
    class="flex size-7 items-center justify-center rounded-full border-2 border-white bg-muted text-xs font-medium"
  >
    {{ member.name[0] }}
  </span>
</template>
