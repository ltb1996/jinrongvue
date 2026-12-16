<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, nextTick } from 'vue'
import type { Panel } from '../finance/data'
import { headers } from '../finance/schema'
import { steps, hunt } from './hunt'
const props = defineProps<{ panels: Panel[]; start: number; row: number }>()
const emit = defineEmits<{
  sync: [panel: number, row: number]
  inspect: [panel: Panel, index: number]
  analyse: [panel: number, row: number]
}>()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const canvas = ref<HTMLCanvasElement>(),
  frame = ref<HTMLElement>()
let engine: ReturnType<typeof hunt> | undefined
const stage = ref(reduced.matches ? 6 : 0),
  failed = ref(false),
  picked = ref<number[]>([]),
  panelIndex = ref(props.start),
  index = ref(props.row),
  filter = ref(''),
  message = ref('')
const task = reactive({ revision: 0, paused: false, speed: 1, skip: reduced.matches, zoom: 1.12 })
const wordTargets = ref(true)
const p = computed(() => props.panels[panelIndex.value]),
  row = computed(() => p.value.points[index.value])
const names = computed(() => [p.value.dimension, ...p.value.columns])
const records = computed(() => [row.value.key, ...row.value.values.map(String)])
const available = computed(() => p.value.points.length)
const columns = computed(() => [0, ...picked.value])
const source = computed(() => {
  if (!p.value.excel) return p.value.source
  const first = p.value.id === 'cash' ? 6 : p.value.id === 'balances' ? 3 : 1
  return [
    p.value.id === 'balances' ? '源行' : headers[0],
    ...headers.slice(first, first + p.value.columns.length),
  ]
    .filter((_, i) => columns.value.includes(i))
    .join(' · ')
})
const computedLoan = computed(
  () => p.value.id === 'loans' && [1, 2].every((n) => picked.value.includes(n)),
)
const result = computed(() => {
  const [a, b, c] = row.value.values
  if (computedLoan.value) return a !== 0 ? b + ' ÷ ' + a + ' × 100 ≈ ' + c + '%' : '余额为零，不能计算'
  if (p.value.id === 'loans' && picked.value.includes(3)) return '新增占比 ' + c + '%'
  return picked.value.length === 1
    ? names.value[picked.value[0]] + ' ' + records.value[picked.value[0]]
    : picked.value.length + ' 个数值字段'
})
const series = computed(() => {
  const start = Math.max(0, Math.min(index.value - 5, available.value - 12))
  const pts = p.value.points.slice(start, start + 12)
  const series = picked.value
    .map((i) => i - 1)
    .filter((i) => p.value.id !== 'loans' || i !== 2 || picked.value.length === 1)
  const all = series.flatMap((i) => pts.map((pt) => pt.values[i]))
  const min = Math.min(0, ...all),
    max = Math.max(0, ...all)
  const y = (n: number) => 116 - (96 * (n - min)) / (max - min || 1)
  return { start, pts, series, min, max, y }
})
const reversed = ref(false)
function trace(i: number) {
  select(panelIndex.value, i)
  reversed.value = true
  message.value = '反查 · 第 ' + row.value.line + (p.value.excel ? ' 行' : ' 条')
}
const colors = ['#8ae6db', '#ffa968', '#ccbcff', '#fbd77f']
const ready = computed(() => stage.value >= 5 || failed.value)
function run(force = false) {
  task.skip = failed.value || (!force && reduced.matches)
  task.paused = false
  task.revision++
  stage.value = task.skip ? 6 : 0
  nextTick(() => engine?.wake())
}
function select(n: number, which = 0) {
  if (n !== panelIndex.value || !picked.value.length)
    picked.value = props.panels[n].columns
      .map((_, i) => i + 1)
      .filter((i) => props.panels[n].id !== 'loans' || i !== 3)
  panelIndex.value = n
  index.value = Math.max(0, Math.min(which, props.panels[n].points.length - 1))
  reversed.value = false
  wordTargets.value = false
  message.value = ''
  run()
}
function toggle(i: number) {
  if (i === 0) {
    run(true)
    return
  }
  if (picked.value.includes(i))
    picked.value = picked.value.length === 1 ? [i] : picked.value.filter((n) => n !== i)
  else picked.value = [...picked.value, i].sort((a, b) => a - b)
  wordTargets.value = true
  message.value = ''
  run(true)
}
function search() {
  const word = filter.value.trim().toLowerCase()
  if (!word) {
    message.value = '请输入字段、日期或记录值'
    return
  }
  const contains = (s: string) => s.toLowerCase().includes(word)
  for (const [i, panel] of props.panels.entries()) {
    const matches = panel.columns.map((s, j) => (contains(s) ? j + 1 : 0)).filter(Boolean)
    const key = panel.points.findIndex(
      (r) => contains(r.key) || r.values.some((n) => String(n) === word),
    )
    if (contains(panel.title) || contains(panel.dimension) || matches.length || key !== -1) {
      select(i, key < 0 ? panel.points.length - 1 : key)
      if (matches.length && word !== '贷款') picked.value = matches
      else if (panel.id === 'loans') picked.value = [1, 2]
      wordTargets.value = true
      message.value = '已定位 · ' + panel.title
      run(true)
      return
    }
  }
  message.value = '本地八个面板中没有匹配项'
}
function closeUp() {
  task.zoom = task.zoom === 1.12 ? 1.95 : 1.12
  if (stage.value !== 6 || task.skip) {
    task.skip = false
    task.paused = false
    task.revision++
  }
  engine?.wake()
}
function unavailable() {
  engine?.destroy()
  engine = undefined
  failed.value = true
  task.skip = true
  stage.value = 6
}
watch(task, () => engine?.wake(), { flush: 'post' })
watch(
  () => props.panels,
  () => {
    picked.value = []
    select(0, 0)
  },
)
watch(
  () => [props.start, props.row],
  () => {
    if (panelIndex.value !== props.start || index.value !== props.row) select(props.start, props.row)
  },
)
watch([panelIndex, index], () => emit('sync', panelIndex.value, index.value))
select(props.start, props.row)
wordTargets.value = true
onMounted(() => {
  try {
    engine = hunt(canvas.value!, frame.value!, task, (n) => (stage.value = n), unavailable)
  } catch {
    unavailable()
  }
})
onBeforeUnmount(() => engine?.destroy())
</script>
<template>
  <section class="spider" aria-label="本地爬虫教学模拟" :title="p.unit">
    <div class="line">
      <form @submit.prevent="search">
        <input
          v-model="filter"
          aria-label="本地检索"
          placeholder="贷款、日期或记录值"
          maxlength="80"
        /><button>检索 ↗</button>
      </form>
      <span class="signal" :class="{ alert: message }" role="status">{{
        message || '本地爬虫教学模拟'
      }}</span>
      <div class="controls" v-if="!failed">
        <button @click="task.paused = !task.paused" :disabled="task.skip">
          {{ task.paused ? '继续' : '暂停' }}
        </button>
        <button @click="task.speed = task.speed === 1 ? 2 : 1" aria-label="切换抓取速度">
          {{ task.speed }}×
        </button>
        <button @click="task.skip = true">跳过</button><button @click="run(true)">回放</button
        ><button @click="closeUp">{{ task.zoom > 1.2 ? '还原' : '近观' }}</button>
      </div>
      <button class="exact" @click="emit('analyse', panelIndex, index)">精确分析 ↗</button>
    </div>
    <div class="arena" ref="frame">
      <div class="record">
        <div class="eyebrow">01　/　{{ p.excel ? '首表' : '模拟' }} · {{ row.line }}　点选字段</div>
        <h2>{{ p.title }}</h2>
        <div class="fields" :class="{ words: wordTargets }">
          <button
            v-for="(label, i) in names"
            :key="label"
            @click="toggle(i)"
            :aria-pressed="columns.includes(i)"
            :title="i ? '点选加入或移出抓取' : '重新抓取当前记录'"
          >
            <span :data-hook="wordTargets && columns.includes(i) ? i : undefined">{{ label }}</span>
            <b :data-hook="!wordTargets && columns.includes(i) ? i : undefined">{{ records[i] }}</b>
          </button>
        </div>
      </div>
      <div class="dock"></div>
      <div class="outcome">
        <div class="eyebrow">02　/　{{ computedLoan ? '新增占比' : '字段取值' }}</div>
        <strong :class="{ ratio: computedLoan }">{{ stage >= 4 ? result : '等待读取' }}</strong>
        <div class="resultPort"></div>
        <svg class="chart" viewBox="0 0 310 139" role="group" aria-label="点选图形反查记录">
          <path d="M12 20H301M12 68H301M12 116H301" stroke="#bbede933" stroke-dasharray="2 4" />
          <path :d="'M12 ' + series.y(0) + 'H301'" stroke="#a4c3c6" />
          <g
            v-for="(r, i) in series.pts"
            :key="r.line"
            :transform="'translate(' + (13 + ((i + 0.5) * 287) / series.pts.length) + ' 0)'"
            role="button"
            tabindex="0"
            :aria-label="'反查 ' + r.key"
            @click="trace(i + series.start)"
            @keydown.enter="trace(i + series.start)"
          >
            <rect
              :x="-143 / series.pts.length"
              y="7"
              :width="286 / series.pts.length"
              height="121"
              :fill="i + series.start === index ? '#bae5ec26' : 'transparent'"
            />
            <g v-if="ready" :key="task.revision">
              <rect
                v-for="(col, k) in series.series"
                class="bar"
                :class="{ instant: task.skip, stopped: task.paused }"
                :style="{ animationDelay: i * 0.028 + 's', transformOrigin: '0 ' + series.y(0) + 'px' }"
                :x="((k - series.series.length / 2) * 157) / series.pts.length / series.series.length"
                :y="Math.min(series.y(r.values[col]), series.y(0))"
                :height="Math.abs(series.y(r.values[col]) - series.y(0))"
                :width="145 / series.pts.length / series.series.length"
                :fill="colors[col]"
              />
            </g>
            <text y="137" fill="#a4bfcd" text-anchor="middle" font-size="10">
              {{ p.id === 'loans' ? r.key.slice(-2) + '月' : r.line }}
            </text>
            <title>
              {{ r.key }}　{{ series.series.map((j) => p.columns[j] + ' ' + r.values[j]).join('　') }}
            </title>
          </g>
        </svg>
        <div class="legend">
          <span v-for="c in series.series" :style="{ color: colors[c] }">{{ p.columns[c] }}</span
          ><span>{{ series.min }} – {{ series.max }}</span>
        </div>
      </div>
      <svg
        class="filaments paths"
        :class="{ reverse: reversed, still: task.skip || task.paused }"
        aria-hidden="true"
      >
        <path class="route" v-for="i in columns" :stroke="colors[Math.max(0, i - 1)]" />
      </svg>
      <svg class="filaments" aria-hidden="true"><path v-for="i in columns" class="silk" /></svg>
      <canvas v-if="!failed" ref="canvas" aria-hidden="true" />
      <span class="cargo" v-for="i in columns" aria-hidden="true">{{ names[i] }}　{{ records[i] }}</span>
    </div>
    <div class="foot">
      <div class="choose">
        <button :disabled="index === 0" @click="select(panelIndex, index - 1)" aria-label="前一笔">
          ←
        </button>
        <span>{{ index + 1 }} / {{ available }}</span>
        <button
          :disabled="index === available - 1"
          @click="select(panelIndex, index + 1)"
          aria-label="后一笔"
        >
          →
        </button>
      </div>
      <code>{{ source }}　/　{{ p.unit }}</code>
      <span class="state">{{
        failed ? '静态图表' : task.skip ? '已显示结果' : task.paused ? '已暂停' : steps[stage]
      }}</span>
      <button @click="emit('inspect', p, index)">核对源记录 ↗</button>
    </div>
  </section>
</template>
<style scoped>
.spider {
  background: #0b151f;
  color: #e2eaea;
  border-radius: 12px;
  overflow: clip;
  --amber: #ffc181;
  --muted: #98afb8;
  --rule: #acdde32b;
  font-size: 14px;
}
.line,
.controls,
.foot,
form,
.choose,
.legend {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
.line,
.foot {
  padding: 12px 2.3%;
  border-bottom: 1px solid var(--rule);
}
form {
  border-bottom: 1px solid #88aba9;
  gap: 6px;
  flex-wrap: nowrap;
}
input {
  background: transparent;
  color: white;
  border: 0;
  width: 12em;
  padding: 6px 0;
}
input::placeholder {
  color: var(--muted);
}
button {
  min-height: 32px;
}
button:hover {
  color: var(--amber);
}
.controls,
.foot .state {
  margin-left: auto;
}
.exact,
.state,
form button {
  color: #87edda;
}
.signal,
code,
.legend {
  font-size: 12px;
  color: var(--muted);
}
.arena {
  isolation: isolate;
  position: relative;
  height: clamp(306px, calc(100svh - 410px), 660px);
  display: grid;
  align-items: center;
  grid-template-columns: 28% 38% 34%;
  padding: 0 3%;
  background:
    radial-gradient(ellipse at 48% 54%, #344853bb, transparent 51%),
    radial-gradient(#96aebb29 0.8px, transparent 0.94px) 50% 50% / 17px 17px;
}
.arena:before,
.arena:after {
  content: '';
  width: min(22vw, 31vh);
  aspect-ratio: 1;
  border: 1px dashed #d7e9ea29;
  position: absolute;
  left: 47.5%;
  top: 50%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  pointer-events: none;
}
.arena:after {
  width: min(18vw, 24vh);
  border-style: solid;
  opacity: 0.5;
}
canvas,
.filaments,
.cargo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}
.cargo {
  inset: 0 auto auto 0;
  opacity: 0;
  background: #8ae6db;
  color: #123038;
  height: auto;
  width: max-content;
  max-width: 43%;
  font: 600 13px/1.45 monospace;
  padding: 2px 6px;
  overflow-wrap: anywhere;
}
.silk {
  stroke: #ceeee9;
  stroke-width: 1.1;
  fill: none;
}
.eyebrow {
  letter-spacing: 0.095em;
  color: var(--muted);
  font-size: 12px;
}
h2 {
  font-size: clamp(19px, 1.8vw, 36px);
  margin: 12px 0 18px;
  font-weight: 500;
}
.fields button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  width: 100%;
  border-bottom: 1px solid var(--rule);
  min-height: clamp(37px, 5.6vh, 71px);
  text-align: left;
  color: var(--muted);
}
.fields button[aria-pressed='true'] {
  color: #d3f1ef;
}
.fields span {
  flex-shrink: 0;
  max-width: 58%;
}
.fields b {
  font-family: Consolas, monospace;
  font-size: clamp(13px, 1.3vw, 21px);
  font-weight: 500;
  overflow-wrap: anywhere;
  text-align: right;
}
.fields button:hover b,
.caught {
  background: var(--amber);
  color: #09131d;
  box-shadow: 0 0 0 3px var(--amber);
}
.dock {
  justify-self: center;
  width: 1px;
  height: 1px;
}
.outcome,
.record {
  min-width: 0;
  overflow-wrap: anywhere;
}
.outcome {
  position: relative;
}
.outcome strong {
  font-size: clamp(14px, 1.16vw, 22px);
  font-weight: 500;
  display: block;
  margin: 11px 0;
  line-height: 1.42;
}
.outcome .ratio {
  font: 500 clamp(19px, 1.91vw, 42px) Georgia;
  color: #effbfb;
}
.resultPort {
  position: absolute;
  top: 50%;
  left: 1%;
}
.chart {
  display: block;
  width: 100%;
  max-height: 26vh;
}
.chart g[role='button'] {
  cursor: pointer;
}
.chart g[role='button']:hover > rect {
  fill: #ffba822e;
}
.legend {
  gap: 6px 14px;
  margin: 10px 0;
}
.foot {
  border-top: 1px solid var(--rule);
  background: #101f29;
}
.foot code {
  overflow-wrap: anywhere;
}
.choose {
  font-family: Consolas, monospace;
}
.choose button {
  width: 32px;
  border: 1px solid var(--rule);
}
.bar {
  animation: openBar 0.46s both;
}
@keyframes openBar {
  from {
    transform: scaleY(0);
  }
}
@media (max-width: 880px) {
  .arena {
    grid-template-columns: 51% 49%;
    grid-template-rows: 52% 48%;
    height: clamp(396px, calc(100svh - 460px), 600px);
    padding-inline: 4%;
  }
  .arena:before,
  .arena:after {
    top: 26%;
    left: 73%;
    width: 35vw;
    max-width: 157px;
  }
  .arena:after {
    width: 30vw;
    max-width: 131px;
  }
  .outcome {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: 35% 62%;
    gap: 6px 3%;
    align-items: center;
  }
  .chart {
    grid-column: 2;
    grid-row: 1/3;
    max-height: 125px;
  }
  .outcome .legend {
    grid-column: 1/-1;
  }
  .outcome .resultPort {
    top: 10%;
    left: 67%;
  }
  .spider {
    font-size: 12px;
  }
  .line,
  .foot {
    gap: 3px 10px;
    padding: 6px 12px;
  }
  .controls {
    gap: 10px;
    margin-left: 0;
  }
  .line form {
    flex: 1;
  }
  .signal {
    display: none;
  }
  .signal.alert {
    display: block;
    font-size: 11px;
  }
  input {
    width: 100%;
  }
  .exact {
    order: -1;
  }
  .line form {
    order: -2;
  }
  .controls {
    width: 100%;
    justify-content: space-between;
  }
  .eyebrow {
    font-size: 10px;
  }
  h2 {
    font-size: 15px;
    margin: 4px 0;
  }
  .fields button {
    min-height: 27px;
    line-height: 1.2;
  }
  .fields b {
    font-size: 12px;
  }
  .foot code {
    order: 1;
    width: 100%;
  }
  .outcome strong,
  .outcome .ratio {
    font-size: 14px;
    margin: 0;
  }
  .legend {
    font-size: 10px;
    margin: 0;
  }
}
.words button {
  flex-direction: row-reverse;
}
.fields .caught {
  background: var(--amber);
  color: #0d2130;
  box-shadow: 0 0 0 3px var(--amber);
}
.words button:hover b {
  background: none;
  color: inherit;
  box-shadow: none;
}
.words button:hover span {
  color: var(--amber);
}
.words button:hover span.caught {
  color: #0d2130;
}
.fields button[aria-pressed='false'] {
  opacity: 0.63;
}
.bar.instant {
  animation: none;
}
.bar.stopped {
  animation-play-state: paused;
}
form button,
.exact {
  white-space: nowrap;
  flex-shrink: 0;
}
@media (max-width: 880px) {
  .arena {
    height: clamp(300px, calc(100svh - 392px), 537px);
    grid-template-rows: 58% 42%;
  }
  .outcome .chart {
    max-height: min(14vh, 105px);
  }
  .outcome strong {
    font-size: 12px;
  }
  .outcome .ratio {
    font-size: 15px;
  }
  .outcome {
    gap: 2px 3%;
  }
  .record {
    padding-top: 3px;
  }
  .foot .state {
    font-size: 11px;
  }
  .foot code {
    font-size: 10px;
    line-height: 1.25;
  }
  .fields button {
    font-size: 11px;
    min-height: 26px;
  }
  .line,
  .foot {
    padding: 3px 10px;
    gap: 0 8px;
  }
  .foot .choose {
    gap: 7px;
  }
  .spider .line button,
  .foot button {
    min-height: 28px;
  }
  .foot .choose button {
    width: 27px;
  }
  .foot {
    padding-block: 6px;
  }
  .eyebrow {
    font-size: 10px;
    letter-spacing: 0;
  }
  .signal.alert {
    order: 2;
  }
}
.paths {
  z-index: -1;
}
.route {
  fill: none;
  stroke-width: 1.3;
  stroke-dasharray: 3 9 1 6;
  opacity: 0.51;
  animation: pathFlow 5s linear infinite;
}
.reverse .route {
  animation-direction: reverse;
}
.still .route {
  animation-play-state: paused;
}
@keyframes pathFlow {
  to {
    stroke-dashoffset: -190;
  }
}
@media (max-width: 880px) {
  .paths {
    opacity: 0.65;
  }
  .controls {
    gap: 6px;
  }
  .foot {
    padding-block: 4px;
  }
  .legend {
    gap: 1px 8px;
  }
  .outcome .chart {
    max-height: 86px;
  }
}
</style>
