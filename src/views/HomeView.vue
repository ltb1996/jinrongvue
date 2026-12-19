<script setup lang="ts">
import Mast from '../atlas/Mast.vue'
</script>
<template>
  <main class="finance-site"><Mast /><RouterView /></main>
</template>
<style>
.finance-site {
  --red: #ff4c56;
  min-height: 100svh;
  background: #09090b;
}
.finance-site > .mast nav .active:after {
  background: var(--red);
}
</style>
