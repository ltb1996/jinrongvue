<script setup lang="ts">
defineProps<{ correct: number; rules?: boolean }>()
</script>
<template>
  <div class="ring">
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="83" stroke="#344752" />
      <circle cx="100" cy="100" r="83" stroke="#7ac7fc" pathLength="100" stroke-dasharray="50 50" />
      <circle
        cx="100"
        cy="100"
        r="83"
        stroke="#73edc6"
        pathLength="100"
        stroke-dashoffset="-50"
        :stroke-dasharray="correct * 2 + ' ' + (100 - correct * 2)"
      />
    </svg>
    <div>
      <b>{{ 50 + correct * 2 }}</b>
      <p>{{ rules ? '考核满分' : '总分 / 100' }}</p>
    </div>
  </div>
</template>
<style scoped>
.ring {
  display: grid;
  place-items: center;
  max-width: 370px;
  margin: auto;
  position: relative;
  text-align: center;
}
svg {
  width:100%;aspect-ratio:1;
  fill: none;
  transform: rotate(-90deg);
  stroke-width: 21;
  overflow: visible;
}
circle {
  transition: stroke-width 0.3s;
}
circle:hover {
  stroke-width: 26;
}
.ring div {
  position: absolute;
  pointer-events: none;
}
b {
  font-size: clamp(42px, 6vw, 76px);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.05em;
}
</style>
