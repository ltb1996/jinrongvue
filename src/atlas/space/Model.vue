<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, shallowRef, watch } from 'vue'
import type { Specimen } from '../lab/lessons'
import type { CameraState } from './bench'
const props = defineProps<{ data: Specimen; intro: boolean }>()
const emit = defineEmits<{ pick: [part: number]; adjust: [day: number, value: number] }>()
const expanded = shallowRef(false),
  hover = shallowRef(-1)
const canvas = shallowRef<HTMLCanvasElement>(),
  lost = shallowRef(false)
const view = reactive<CameraState>({ zoom: 1, pitch: 0, yaw: 0, split: !props.intro, focus: -1 })
let engine: ReturnType<typeof import('./bench').bench> | undefined
function closeView(e: KeyboardEvent) {
  if (expanded.value) {
    e.preventDefault()
    e.stopPropagation()
    expanded.value = false
  }
}
function end() {
  engine?.destroy()
  engine = undefined
}
function fallback() {
  lost.value = true
  end()
}
onMounted(async () => {
  try {
    const { bench } = await import('./bench')
    await new Promise(requestAnimationFrame)
    if (canvas.value) engine = bench(canvas.value, view, () => props.data, fallback)
  } catch {
    fallback()
  }
})
onBeforeUnmount(end)
watch(
  () => props.data,
  () => engine?.wake(),
)
watch(view, () => engine?.wake())
watch(
  () => props.intro,
  () => reset(),
)
watch(
  () => props.data.topic,
  () => {
    view.focus = props.data.topic
    view.zoom = 1.06
    view.split = true
  },
)
let drag:
  | { x: number; y: number; id: number; angle: number; pitch: number; hit: number; editing?: boolean }
  | undefined
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  const hit = props.data.kind === 3 ? (engine?.pick(e.clientX, e.clientY) ?? -1) : -1
  drag = { hit, x: e.clientX, y: e.clientY, id: e.pointerId, angle: view.yaw, pitch: view.pitch }
  canvas.value?.setPointerCapture(e.pointerId)
}
function rotate(e: PointerEvent) {
  if (!drag) {
    if (e.pointerType === 'mouse') hover.value = engine?.hover(e.clientX, e.clientY) ?? -1
    return
  }
  if (drag.id !== e.pointerId) return
  if (drag.hit >= 10) {
    if (drag.editing || Math.abs(e.clientY - drag.y) > 4) {
      drag.editing = true
      const day = drag.hit - 10,
        value = engine?.ordinate(e.clientX, e.clientY, day)
      if (value != null) emit('adjust', day, value)
    }
    return
  }
  view.yaw = drag.angle - (e.clientX - drag.x) * 0.008
  view.pitch = Math.max(-1, Math.min(0.94, drag.pitch + (e.clientY - drag.y) * 0.007))
}
function release(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  const d = drag.editing ? Infinity : Math.hypot(e.clientX - drag.x, e.clientY - drag.y)
  drag = undefined
  if (d > 6) return
  const hit = engine?.pick(e.clientX, e.clientY) ?? -1
  if (hit === -1) {
    reset()
    return
  }
  if (props.intro && props.data.kind !== 6) expanded.value = false
  emit('pick', hit)
  view.focus = hit >= 10 ? 1 : hit
  view.zoom = 1.32
  view.split = true
}
function reset(split = !props.intro) {
  Object.assign(view, { zoom: 1, yaw: 0, pitch: 0, focus: -1, split })
}
function present(step: number) {
  view.yaw = [-0.38, 0.32, 0.06][step % 3]
  view.pitch = [0.09, -0.17, 0.12][step % 3]
  view.zoom = 1.03
  view.split = step % 3 !== 2
}
defineExpose({ reset, present })
</script>
<template>
  <div class="specimen" :class="{ expanded }" @keydown.esc="closeView">
    <span class="tip" v-if="hover >= 0 || expanded">{{
      hover >= 10 ? '上下拖动 · ' + data.values[hover - 10] : data.tags[hover] || '拖动旋转 · 点选聚焦'
    }}</span>
    <span v-if="!lost" class="loading">正在装配模型…</span>
    <canvas
      v-if="!lost"
      ref="canvas"
      tabindex="0"
      aria-label="三维教学模型，可拖动旋转，点击部件聚焦"
      @pointerdown="start"
      @pointermove="rotate"
      @pointerleave="hover = -1"
      @pointerup="release"
      @pointercancel="drag = undefined"
      @keydown.left.prevent="view.yaw += 0.2"
      @keydown.right.prevent="view.yaw -= 0.2"
      @keydown.home.prevent="reset()"
    />
    <div v-if="lost" class="flat">
      <span>平面交互视图</span>
      <button
        v-for="(n, i) in data.tags"
        :key="i"
        :aria-pressed="data.topic === i"
        @click="emit('pick', i)"
      >
        {{ n }}
      </button>
    </div>
    <div class="adjust" v-else>
      <button @click="reset(!view.split)">{{ view.split ? '合拢' : '拆开' }}</button>
      <button aria-label="向左旋转" @click="view.yaw += 0.42">↶</button>
      <button aria-label="缩小" @click="view.zoom = Math.max(0.66, view.zoom - 0.2)">−</button>
      <button aria-label="放大" @click="view.zoom = Math.min(2.35, view.zoom + 0.2)">＋</button>
      <button @click="reset()">复位</button>
      <button class="expand" :aria-pressed="expanded" @click="expanded = !expanded">
        {{ expanded ? '收起' : '大图' }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.specimen {
  position: relative;
  background: radial-gradient(ellipse at 50% 45%, #21394a, #0d1821 74%);
  color: white;
  isolation: isolate;
  border-radius: 20px;
  view-transition-name: artifact;
}
canvas {
  position: absolute;
  width: 100%;
  height: calc(100% - 44px);
  border-radius: 20px;
  touch-action: none;
  cursor: grab;
}
canvas:active {
  cursor: grabbing;
}
.adjust {
  position: absolute;
  bottom: 7px;
  display: flex;
  left: 50%;
  transform: translateX(-50%);
  border-radius: 26px;
  background: #101b23e6;
  padding: 2px 8px;
}
button {
  white-space: nowrap;
  min-width: 40px;
  padding: 6px 10px;
  font-weight: 600;
  font-size: 15px;
  border-radius: 24px;
}
button:hover,
[aria-pressed='true'] {
  background: #a2f6d3;
  color: #13235a;
}
.flat {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 1em;
  height: 100%;
}
.flat span {
  width: 100%;
  text-align: center;
}
.loading {
  position: absolute;
  inset: 0 0 44px;
  display: grid;
  place-items: center;
  letter-spacing: 0.06em;
}
.specimen:has(canvas[data-ready]) .loading {
  display: none;
}
.specimen.expanded {
  position: fixed;
  inset: 0;
  height: 100svh !important;
  z-index: 8;
  border-radius: 0;
}
.expanded canvas {
  border-radius: 0;
}
.tip {
  position: absolute;
  top: 10px;
  left: 12px;
  background: #102333e6;
  border-radius: 5px;
  padding: 4px 12px;
  z-index: 2;
  pointer-events: none;
  font:
    14px/1.6 Consolas,
    'Microsoft YaHei',
    sans-serif;
}
@media (max-width: 420px) {
  .adjust {
    padding-inline: 2px;
  }
  .adjust button {
    min-width: 33px;
    padding-inline: 7px;
  }
}
</style>
