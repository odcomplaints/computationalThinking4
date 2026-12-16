<script setup lang="ts">
import type { Member } from '~/types/board'

// Picture of a member, or their initial if Google sent none. The ring shows a state,
// e.g. green for online; without one it only separates overlapping avatars.
withDefaults(defineProps<{ member: Member; ring?: string }>(), { ring: 'white' })
</script>

<template>
  <img
    v-if="member.avatarUrl"
    referrerpolicy="no-referrer"
    :src="member.avatarUrl"
    :alt="member.name"
    :title="member.name"
    class="size-7 rounded-full"
    :style="{ boxShadow: `0 0 0 2px ${ring}` }"
  >
  <span
    v-else
    :title="member.name"
    class="flex size-7 items-center justify-center rounded-full bg-muted text-xs"
    :style="{ boxShadow: `0 0 0 2px ${ring}` }"
  >{{ member.name[0] }}</span>
</template>
