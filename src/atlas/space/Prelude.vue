<script setup lang="ts">
import { onMounted, onBeforeUnmount, shallowRef, computed } from 'vue'
import { useRouter } from 'vue-router'
import { mark, week, days, chime } from './ink'
import Brand from '../Brand.vue'
const emit = defineEmits<{ skip: [] }>()
const router = useRouter()
const canvas = shallowRef<HTMLCanvasElement>(),
  progress = shallowRef(0),
  playing = shallowRef(false),
  sound = shallowRef(false),
  exit = shallowRef(0)
const points = week.map((value, i) => ({ ...mark(i / 6), value }))
const today = computed(() => Math.round(progress.value * 6))
const path = (t: number) =>
  [...points.slice(0, Math.floor(t * 6) + 1), mark(t)]
    .map(({ x, y }) => x * 1000 + ',' + y * 1000)
    .join(' ')
const state = { progress: 0, x: 0, y: 0, out: 0, down: false }
let engine: ReturnType<typeof import('./engrave').engrave> | undefined,
  raf = 0,
  down = -1
function lost() {
  engine?.destroy()
  engine = undefined
}
onMounted(async () => {
  try {
    const { engrave } = await import('./engrave')
    if (canvas.value) engine = engrave(canvas.value, state, lost)
  } catch {
    lost()
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  if (engine && state.out === 1 && router.currentRoute.value.name === 'projectindex') {
    engine.handoff()
    engine = undefined
  } else lost()
})
function manual(t: number) {
  cancelAnimationFrame(raf)
  playing.value = false
  seek(t)
}
function seek(t: number) {
  const last = today.value
  progress.value = state.progress = Math.max(0, Math.min(1, t))
  exit.value = state.out = 0
  if (last !== today.value && sound.value) chime(today.value)
  engine?.wake()
}
function move(e: PointerEvent) {
  state.x = e.clientX / innerWidth - 0.5
  state.y = e.clientY / innerHeight - 0.5
  if (e.pointerId === down) seek((state.x + 0.37) / 0.74)
}
function grab(e: PointerEvent) {
  if (e.button !== 0 || !e.isPrimary) return
  cancelAnimationFrame(raf)
  playing.value = false
  down = e.pointerId
  state.down = true
  ;(e.currentTarget as HTMLElement).setPointerCapture(down)
  move(e)
}
function cancel() {
  down = -1
  state.down = false
}
function release(e: PointerEvent) {
  if (down !== e.pointerId) return
  down = -1
  state.down = false
  if (progress.value > 0.97) run()
}
function enter() {
  try {
    localStorage.setItem('usy-ink', '1')
  } catch {}
  void router.replace('/projectindex')
}
function run() {
  if (down !== -1) cancel()
  cancelAnimationFrame(raf)
  if (playing.value) {
    playing.value = false
    return
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    enter()
    return
  }
  playing.value = true
  const begin = performance.now(),
    tail = engine ? 0.64 : 0.18,
    start = progress.value + exit.value * tail
  function advance(t: number) {
    const f = start + (t - begin) / 2450
    seek(Math.min(f, 1))
    exit.value = state.out = Math.min(1, Math.max(0, (f - 1) / tail))
    if (exit.value === 1) raf = requestAnimationFrame(enter)
    else raf = requestAnimationFrame(advance)
  }
  raf = requestAnimationFrame(advance)
}
function audio() {
  sound.value = !sound.value
  if (sound.value) chime(today.value)
}
</script>
<template>
  <main class="opening" :data-flight="exit === 1" @pointermove="move">
    <canvas ref="canvas" aria-hidden="true" />
    <div class="paper">
      <header>
        <Brand /><button :aria-pressed="sound" @click="audio">
          {{ sound ? '♫ 声音开' : '♫ 声音关' }}</button
        ><button @click="emit('skip')">跳过开场 →</button>
      </header>
      <section :style="{ opacity: Math.max(0, 1 - exit * 4) }">
        <p>金融数据可视化　 /　 前端实验室</p>
        <h1>从一笔，到一幅图。</h1>
      </section>
      <div
        class="track"
        :style="{ opacity: Math.max(0, 1 - exit * 2.8) }"
        @pointerdown="grab"
        @pointerup="release"
        @pointercancel="cancel"
        role="slider"
        tabindex="0"
        aria-label="向右描出七天的数据"
        aria-valuemin="1"
        aria-valuemax="7"
        :aria-valuenow="today + 1"
        :aria-valuetext="days[today] + ' ' + week[today]"
        @keydown.right.prevent="manual(progress + 1 / 6)"
        @keydown.left.prevent="manual(progress - 1 / 6)"
        @keydown.enter.prevent="run"
      >
        <svg preserveAspectRatio="none" viewBox="0 0 1000 1000" aria-hidden="true">
          <polyline :points="path(1)" class="guide" />
          <polyline :points="path(progress)" class="stroke" />
        </svg>
        <div
          v-for="(p, i) in points"
          :key="i"
          :class="{ lit: i <= progress * 6, here: i === today }"
          :style="{ left: p.x * 100 + '%', top: p.y * 100 + '%' }"
        >
          <span>{{ p.value }}</span>
        </div>
      </div>
      <footer>
        <p>{{ days[today] }}　/　{{ week[today] }}</p>
        <button @click="run">
          {{ playing ? '暂停描线' : progress === 1 ? '进入序章 →' : '自动描线　↗' }}
        </button>
        <p class="hint" v-if="!progress && !playing">向右拖动笔尖，连起七天的数据</p>
      </footer>
    </div>
  </main>
</template>
<style scoped>
.opening {
  position: relative;
  min-height: 100svh;
  color: #fcf9f1;
  background: radial-gradient(ellipse at 68% 43%, #1e539f, #091238 70%);
  isolation: isolate;
}
canvas,
.paper,
.track,
.track svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
header,
footer {
  display: flex;
  align-items: center;
  gap: 26px;
  position: absolute;
  inset: 4% var(--edge) auto;
  z-index: 2;
  font-size: 15px;
}
header > :first-child {
  margin-right: auto;
}
button {
  min-height: 44px;
}
section {
  position: absolute;
  top: 17%;
  width: 100%;
  text-align: center;
}
section p {
  color: #ace5dc;
  letter-spacing: 0.22em;
  font-size: clamp(13px, 1.1vw, 20px);
}
h1 {
  margin: 1.5vh 0 0;
  font:
    500 clamp(34px, 5vw, 104px) / 1.4 'STSong',
    'SimSun',
    serif;
  letter-spacing: 0.025em;
}
.track {
  touch-action: none;
  cursor: ew-resize;
  user-select: none;
}
polyline {
  stroke: #f7ffff97;
  stroke-width: 1.4;
  fill: none;
  vector-effect: non-scaling-stroke;
}
.guide {
  stroke-dasharray: 3 7;
}
.stroke {
  stroke: #defff3;
  stroke-width: 3;
  filter: drop-shadow(0 0 6px #61fcff);
}
.track div {
  position: absolute;
  width: 10px;
  height: 10px;
  translate: -50% -50%;
  border: 1.5px solid white;
  background: #11375c;
  border-radius: 50%;
}
.track span {
  position: absolute;
  bottom: 22px;
  left: 50%;
  text-shadow:
    0 1px 4px #061838,
    0 0 6px #061838;
  translate: -50%;
  font:
    16px Consolas,
    monospace;
  color: #fafff6;
}
.track .lit {
  background: #ffda91;
  border-color: #fff5c9;
  box-shadow: 0 0 22px #ffdb90;
}
.here:after {
  content: '';
  position: absolute;
  inset: -17px;
  border: 1px solid #fff8c9;
  border-radius: 100%;
  animation: sonar 2s infinite;
}
@keyframes sonar {
  from {
    transform: scale(0.6);
  }
  to {
    opacity: 0;
    transform: scale(1.4);
  }
}
footer {
  top: auto;
  bottom: 6%;
  justify-content: space-between;
  flex-wrap: wrap;
  text-shadow: 0 1px 5px #071739;
}
footer button {
  border: 1px solid #ffffff70;
  border-radius: 40px;
  padding: 0 25px;
  background: #0a15388c;
}
.hint {
  position: absolute;
  left: 50%;
  translate: -50%;
  white-space: nowrap;
}
@media (max-width: 740px) {
  header,
  footer {
    gap: 14px;
    font-size: 14px;
  }
  footer p {
    background: #081532b8;
    padding: 5px 9px;
    border-radius: 8px;
  }
  .hint {
    bottom: 64px;
  }
  section {
    top: 20%;
  }
  .track span {
    font-size: 14px;
  }
  h1 {
    font-size: 8vw;
  }
}
@media (max-height: 510px) {
  section {
    top: 17%;
  }
  h1 {
    font-size: 7vh;
  }
  section p {
    display: none;
  }
  .hint {
    bottom: auto;
  }
}
</style>
