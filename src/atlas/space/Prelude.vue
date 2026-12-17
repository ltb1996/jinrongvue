<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { iceSound } from '../ice/sound'
import { trace } from '../ice/trace'
import { loop } from '../ice/loop'
import type { Point } from '../ice/frost'
import Brand from '../Brand.vue'
const emit = defineEmits<{ skip: [] }>()
const router = useRouter(),
  canvas = ref<HTMLCanvasElement>(),
  paper = ref<HTMLCanvasElement>(),
  sound = ref(true),
  flight = ref(false),
  drawing = ref(false),
  fallback = ref(false)
type Ice = ReturnType<typeof import('../ice/frost').frost>
let engine: (Omit<Ice, 'enclose'> & Partial<Pick<Ice, 'enclose'>>) | undefined
let path: Point[] = [],
  down = -1,
  last = 0,
  raf = 0,
  previous: Point = { x: 0.5, y: 0.5 }
let foley: ReturnType<typeof iceSound> | undefined
function present(x: number, y: number, held: boolean) {
  if (!flight.value) foley?.frame(x, y, held)
}
const center = { x: 0.5, y: 0.46 }
function enableAudio() {
  if (!sound.value) return
  try {
    foley ??= iceSound()
    foley.resume()
  } catch {
    sound.value = false
  }
}
function audio() {
  sound.value = !sound.value
  if (sound.value) enableAudio()
  else {
    foley?.close()
    foley = undefined
  }
}
function lost() {
  engine?.destroy()
  engine = paper.value ? trace(paper.value, present) : undefined
  fallback.value = true
}
onMounted(async () => {
  enableAudio()
  try {
    const { frost } = await import('../ice/frost')
    if (canvas.value) engine = frost(canvas.value, lost, present)
  } catch {
    lost()
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  engine?.destroy()
  foley?.close()
})
function move(e: PointerEvent) {
  if (flight.value || !e.isPrimary) return
  const p = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }
  const d = (a: Point) => Math.hypot((p.x - a.x) * innerWidth, (p.y - a.y) * innerHeight)
  const held = down === e.pointerId
  if (held && (!path.length || d(path[path.length - 1]) > 3)) {
    if (path.length >= 1600) path = path.slice(-800)
    path.push(p)
    if (engine?.enclose) {
      const near = d(path[0]) < Math.min(innerWidth, innerHeight) * 0.26
      engine.enclose(near ? loop(path, innerWidth, innerHeight) : undefined)
    }
  }
  engine?.move(p, held, d(previous) / Math.max(1, e.timeStamp - last))
  previous = p
  last = e.timeStamp
}
function grab(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0 || flight.value) return
  down = e.pointerId
  path = []
  drawing.value = true
  previous = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }
  ;(e.currentTarget as HTMLCanvasElement).setPointerCapture(down)
  move(e)
}
function release(e: PointerEvent) {
  if (e.pointerId !== down) return
  drawing.value = false
  down = -1
  engine?.move(previous, false, 0)
  const seed = loop(path, innerWidth, innerHeight)
  path = []
  if (e.type === 'pointerup' && seed) reveal(seed)
  else engine?.enclose?.(undefined)
}
async function enter() {
  await router.isReady()
  if (router.currentRoute.value.name === 'login') await router.replace('/projectindex')
  emit('skip')
}
function reveal(p: Point) {
  if (flight.value) return
  flight.value = true
  foley?.open()
  if (!engine || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    enter()
    return
  }
  const start = performance.now()
  function frame(t: number) {
    const a = Math.min(1, (t - start) / 1370)
    engine?.reveal(p, a * a * (2 - a))
    if (a < 1) raf = requestAnimationFrame(frame)
    else enter()
  }
  raf = requestAnimationFrame(frame)
}
</script>
<template>
  <main @pointerdown="enableAudio" @pointerup="enableAudio" @keydown="enableAudio" class="opening" :data-flight="flight">
    <canvas
      ref="canvas"
      :class="{ fallback }"
      tabindex="0"
      aria-label="按住自由画，画一个圈进入项目。按回车直接进入"
      @keydown.enter.prevent="reveal(center)"
      @pointerdown="grab"
      @pointermove="move"
      @pointerup="release"
      @lostpointercapture="release"
      @pointercancel="release"
    />
    <canvas v-show="fallback" class="surface" ref="paper" aria-hidden="true" />
    <div class="hint" :class="{ hidden: drawing || flight }">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle
          class="trail"
          cx="60"
          cy="60"
          r="57"
          stroke="white"
          stroke-linecap="round"
          stroke-width="2.4"
          stroke-dasharray="12 346"
          fill="none"
        />
        <circle
          v-for="i in 11"
          :key="i"
          cx="60"
          cy="60"
          r="57"
          stroke="white"
          stroke-linecap="round"
          stroke-width="3.6"
          stroke-dasharray="5 354"
          :transform="'rotate(' + (-4 * i + 4) + ' 60 60)'"
          :opacity="1 - i / 12"
          filter="blur(.64px)"
          fill="none"
        />
        <circle cx="115.74" cy="71.92" r="2.8" fill="white" />
      </svg>
      <strong>在冰上画一个圈</strong>
    </div>
    <header>
      <Brand /><button @click="audio">♫ 声音{{ sound ? '开' : '关' }}</button
      ><button @click="$emit('skip')">跳过开场 →</button>
    </header>
    <footer>
      <span>金融数据可视化　 /　 USY</span><button @click="reveal(center)">直接进入 ↗</button>
    </footer>
  </main>
</template>
<style scoped>
.opening {
  position: relative;
  height: 100dvh;
  overflow: hidden;
  color: white;
  background: radial-gradient(ellipse at center, #fffef7, #ede8dd);
  user-select: none;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}
canvas:active {
  cursor: grabbing;
}
.surface {
  pointer-events: none;
  position: absolute;
  inset: 0;
}
.fallback {
  background:
    linear-gradient(#20584eab, #a6ddcf66),
    url('../ice/Color.webp') center / cover;
  background-blend-mode: color;
}
header,
footer {
  display: flex;
  align-items: center;
  gap: 2em;
  position: absolute;
  left: 4vw;
  right: 4vw;
  font-size: 14px;
  transition: opacity 0.35s;
  pointer-events: none;
}
header {
  top: 4vh;
  text-shadow: 0 1px 7px #0c3a36;
}
header .brand {
  margin-right: auto;
}
button {
  min-height: 42px;
  pointer-events: auto;
}
button:hover {
  text-decoration: underline;
  text-underline-offset: 6px;
}
footer {
  bottom: 4vh;
  justify-content: space-between;
  color: #083831;
  letter-spacing: 0.06em;
  font-weight: 600;
}
footer button {
  border: 1px solid #09362966;
  border-radius: 32px;
  padding: 0 20px;
  background: #ddfff450;
}
.hint {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  width: min(42svh, 57vw);
  aspect-ratio: 1;
  pointer-events: none;
  transition: opacity 0.35s;
}
.hint strong {
  letter-spacing: 0.28em;
  position: absolute;
  text-shadow: 0 2px 7px #113b34;
  font-size: clamp(14px, 1.4vw, 22px);
  font-weight: 500;
}
.hint svg {
  width: 100%;
  animation: orbit 3.6s linear infinite;
}
@keyframes orbit {
  to {
    transform: rotate(360deg);
  }
}
.hidden,
[data-flight='true'] header,
[data-flight='true'] footer {
  opacity: 0;
}
@media (max-width: 560px) {
  header,
  footer {
    gap: 12px;
    font-size: 12px;
  }
  footer button {
    padding: 0 12px;
  }
  .hint strong {
    letter-spacing: 0.14em;
  }
}
</style>
