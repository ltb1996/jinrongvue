<script setup lang="ts">
import { onMounted, onBeforeUnmount, watch, shallowRef } from 'vue'
import { week } from './ink'
import { receive } from './transfer'
const props = defineProps<{ chapter: number }>()
const slot = shallowRef<HTMLDivElement>(),
  failed = shallowRef(false)
let app: ReturnType<typeof import('./folio').folio> | undefined
function lost() {
  failed.value = true
  app?.destroy()
  app = undefined
}
onMounted(async () => {
  const arriving = receive()
  try {
    const land = arriving?.land ?? (await import('./folio')).folio
    if (!slot.value) return
    const canvas = arriving?.canvas ?? document.createElement('canvas')
    canvas.setAttribute('aria-label', '七张票面按周一到周日标出 150、230、224、218、135、147 和 260')
    canvas.removeAttribute('aria-hidden')
    slot.value.appendChild(canvas)
    app = land(canvas, () => props.chapter, lost, slot.value, arriving?.rig)
  } catch {
    arriving?.rig.app.destroy()
    lost()
  }
})
onBeforeUnmount(() => app?.destroy())
watch(
  () => props.chapter,
  () => app?.wake(),
)
</script>
<template>
  <div class="folio" ref="slot">
    <svg v-if="failed" viewBox="0 0 420 320" aria-label="七日柱形图">
      <g v-for="(n, i) in week" :key="i" fill="#bcf5de">
        <rect :x="60 * i + 4" :y="305 - n" width="48" :height="n" />
        <text :x="60 * i + 10" :y="293 - n">{{ n }}</text>
      </g>
    </svg>
  </div>
</template>
<style scoped>
.folio {
  position: relative;
  min-height: 0;
  view-transition-name: artifact;
}
.folio :deep(canvas),
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.folio:has(canvas[data-flight]) {
  view-transition-name: none;
}
.folio :deep(canvas[data-flight]) {
  position: fixed;
  pointer-events: none;
  width: 100vw;
  height: 100svh;
  z-index: 2;
}
.folio:has(svg) :deep(canvas) {
  display: none;
}
</style>
