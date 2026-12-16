<script setup lang="ts">
import { shallowRef } from 'vue'
defineProps<{ src: string; alt: string }>()
const zoom = shallowRef<HTMLDialogElement>()
</script>
<template>
  <button class="plate" @click="zoom?.showModal()">
    <img :src="src" :alt="alt" loading="lazy" /><span>放大原图 ⤢</span>
  </button>
  <dialog ref="zoom" :aria-label="alt">
    <button class="rim" @click="zoom?.close()">关闭 ×</button><img :src="src" :alt="alt" loading="lazy" />
  </dialog>
</template>
<style scoped>
.plate {
  position: relative;
  display: block;
  background: white;
  border: 1px solid var(--line);
  padding: 8px;
  width: 100%;
}
.plate img {
  max-height: 380px;
  object-fit: contain;
  margin: auto;
}
span {
  position: absolute;
  right: 6px;
  bottom: 6px;
  padding: 6px 10px;
  background: #141d46e6;
  font-size: 13px;
  color: white;
  border-radius: 4px;
}
dialog {
  max-width: 94vw;
  width: fit-content;
  padding: 12px;
}
dialog img {
  min-width: min(70vw, 780px);
  max-width: none;
}
dialog button {
  position: sticky;
  left: 0;
  top: 0;
  background: white;
}
</style>
