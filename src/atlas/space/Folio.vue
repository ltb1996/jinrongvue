<script setup lang="ts">
import { onMounted, onBeforeUnmount, watch, shallowRef } from 'vue'
import { week } from './ink'
const props = defineProps<{ chapter: number }>()
const canvas = shallowRef<HTMLCanvasElement>(),
  failed = shallowRef(false)
let app: ReturnType<typeof import('./folio').folio> | undefined
function lost() {
  failed.value = true
  app?.destroy()
  app = undefined
}
onMounted(async () => {
  try {
    const { folio } = await import('./folio')
    if (canvas.value) app = folio(canvas.value, () => props.chapter, lost)
  } catch {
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
  <div class="folio">
    <canvas
      v-if="!failed"
      ref="canvas"
      aria-label="七张票面按周一到周日标出 150、230、224、218、135、147 和 260"
    />
    <svg v-else viewBox="0 0 420 320" aria-label="七日柱形图">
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
canvas,
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
