<script setup lang="ts">
import { provide, ref } from 'vue'
import Prelude from './atlas/space/Prelude.vue'

// A fresh document always starts on the ice. Hash navigation keeps this instance.
const opening = ref(true)
provide('replayOpening', () => (opening.value = true))
</script>
<template>
  <Prelude v-if="opening" @skip="opening = false" />
  <RouterView v-else />
</template>
