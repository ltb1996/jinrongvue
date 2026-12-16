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
.finance-site > .mast {
  color: #eeedeb;
  background: #09090b;
  min-height: clamp(48px, 7svh, 74px);
  border-color: #29292c;
}
.finance-site > .mast nav .active:after {
  background: var(--red);
  height: 2px;
}
@media (max-width: 740px) {
  .finance-site > .mast {
    min-height: 78px;
  }
}
@media (max-width: 740px) and (max-height: 790px) {
  .finance-site > .mast {
    min-height: 46px;
  }
}
</style>
