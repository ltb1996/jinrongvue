<script setup lang="ts">
import { provide, ref } from 'vue'
import Prelude from './atlas/space/Prelude.vue'

// A dedicated exhibit link opens directly. Ordinary lessons keep the ice opening.
const entry = new URL(location.hash.slice(1) || '/', location.origin)
const opening = ref(entry.pathname !== '/screen' && entry.searchParams.get('show') !== '1')
provide('replayOpening', () => (opening.value = true))
</script>
<template>
  <Prelude v-if="opening" @skip="opening = false" />
  <RouterView v-else />
</template>
