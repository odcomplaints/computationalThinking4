<script setup lang="ts">
// Who else has the board open. A click on an avatar follows that person: this screen
// shows what they see. A second click, or scrolling yourself, ends it.
const { peers, followingId } = usePresence()

function toggleFollow(peerId: string) {
  followingId.value = followingId.value === peerId ? null : peerId
}
</script>

<template>
  <div v-if="peers.length" class="fixed right-6 top-6 flex gap-2 rounded-xl border bg-white p-2 shadow-lg">
    <button
      v-for="peer in peers"
      :key="peer.id"
      class="rounded-full"
      :class="followingId === peer.id ? 'outline-2 outline-offset-2' : ''"
      :style="{ outlineColor: peerColor(peer.id) }"
      :aria-label="`${peer.user.name} folgen`"
      @click="toggleFollow(peer.id)"
    >
      <MemberAvatar :member="peer.user" :ring="peerColor(peer.id)" />
    </button>
  </div>
</template>
