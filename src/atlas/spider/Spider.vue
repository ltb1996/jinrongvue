<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch, nextTick } from 'vue'
import type { Panel } from '../finance/data'
import { fieldNames, lookup, passage } from './reading'
import { useRoute } from 'vue-router'
import { steps, hunt } from './hunt'
const props = defineProps<{ panels: Panel[]; start: number; row: number; sleeping?: boolean }>()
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
const task = reactive({
  revision: 0,
  paused: false,
  speed: 1,
  skip: reduced.matches,
  zoom: 1.12,
  spin: 0,
  tilt: 0.76,
  sleeping: false,
})
const reading = ref(useRoute().query.read === '1'),
  completed = ref<number[]>([]),
  takeValues = ref(false)
function switchText() {
  reading.value = !reading.value
  takeValues.value = false
  task.zoom = 1.12
  run(true)
}
function collect(lines: number[]) {
  completed.value = lines
}
const wordTargets = ref(true),
  paired = ref(true)
function changeGrip() {
  paired.value = !paired.value
  wordTargets.value = true
  run(true)
}
const p = computed(() => props.panels[panelIndex.value]),
  row = computed(() => p.value.points[index.value])
const names = computed(() => [p.value.dimension, ...p.value.columns])
const records = computed(() => [row.value.key, ...row.value.values.map(String)])
const available = computed(() => p.value.points.length)
const columns = computed(() => [0, ...picked.value])
const labels = computed(() => fieldNames(p.value))
const pocket = matchMedia('(max-width:570px)'),
  short = ref(pocket.matches)
function reflow() {
  short.value = pocket.matches
  if (reading.value && !task.skip) task.revision++
}
pocket.addEventListener('change', reflow)
onBeforeUnmount(() => pocket.removeEventListener('change', reflow))
const paragraphs = computed(() =>
  passage(p.value, index.value, columns.value, takeValues.value, short.value),
)
const source = computed(() =>
  p.value.excel ? labels.value.filter((_, i) => columns.value.includes(i)).join(' · ') : p.value.source,
)
// Keep two legs planted. On longer rows alternate the remaining contacts across the two sides.
const hooks = computed(() => {
  const n = columns.value.length
  return labels.value.map((_, i) => {
    const j = columns.value.indexOf(i)
    if (j < 0) return { word: false, value: false }
    if (!paired.value) return { word: wordTargets.value, value: !wordTargets.value }
    if (n <= 3) return { word: true, value: true }
    if (n === 4) return { word: true, value: j === 0 || j === 3 }
    return { word: j % 2 === 0, value: j === 0 || j % 2 !== 0 }
  })
})
const payload = computed(() =>
  reading.value
    ? paragraphs.value.flatMap((entry) =>
        entry.parts.filter((part) => part.grab).map(({ i, text }) => ({ i, text })),
      )
    : hooks.value.flatMap(({ word, value }, i) => {
        const both = word && value
        const pair = labels.value[i] + '　' + records.value[i]
        return [
          ...(word ? [{ i, text: both ? labels.value[i] : pair }] : []),
          ...(value ? [{ i, text: both ? records.value[i] : pair }] : []),
        ]
      }),
)
const computedLoan = computed(
  () => p.value.id === 'loans' && [1, 2].every((n) => picked.value.includes(n)),
)
const lastRead = computed(() => {
  if (!reading.value || stage.value >= 4 || task.skip || reversed.value) return
  return paragraphs.value.find((r) => r.point.line === completed.value.at(-1))?.point
})
const result = computed(() => {
  const point = lastRead.value || row.value
  const [a, b, c] = point.values
  if (computedLoan.value) return a !== 0 ? b + ' ÷ ' + a + ' × 100 ≈ ' + c + '%' : '余额为零，不能计算'
  if (p.value.id === 'loans' && picked.value.includes(3)) return '新增占比 ' + c + '%'
  return picked.value.length === 1
    ? names.value[picked.value[0]] + ' ' + point.values[picked.value[0] - 1]
    : picked.value.length + ' 个数值字段'
})
const series = computed(() => {
  const start = Math.max(0, Math.min(index.value - 5, available.value - 12))
  const pts = p.value.points.slice(start, start + 12)
  const series = picked.value.map((i) => i - 1)
  const all = series.flatMap((i) => pts.map((pt) => pt.values[i]))
  const min = Math.min(0, ...all),
    max = Math.max(0, ...all)
  const y = (n: number) => 116 - (96 * (n - min)) / (max - min || 1)
  const barWidth = 145 / pts.length / series.length
  const barX = (k: number) => ((k - series.length / 2) * 157) / pts.length / series.length
  return { start, pts, series, min, max, y, barWidth, barX }
})
const reversed = ref(false)
function trace(i: number) {
  select(panelIndex.value, i)
  reversed.value = true
  message.value = '反查 · 第 ' + row.value.line + (p.value.excel ? ' 行' : ' 条')
}
const colors = ['#ff8589', '#efece6', '#ccbcff', '#fbd77f']
const ready = computed(() => stage.value >= 5 || task.skip || reversed.value || failed.value)
function skip() {
  task.zoom = 1.12
  task.skip = true
  stage.value = 6
}
function run(force = false) {
  completed.value = []
  if (!force) task.zoom = 1.12
  if (force) reversed.value = false
  task.skip = failed.value || (!force && reduced.matches)
  task.paused = false
  task.revision++
  stage.value = task.skip ? 6 : 0
  nextTick(() => engine?.wake())
}
function select(n: number, which = 0) {
  if (n !== panelIndex.value) reading.value = false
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
  if (p.value.id === 'loans' && (i === 3 || picked.value.includes(3))) picked.value = [i]
  else if (picked.value.includes(i))
    picked.value = picked.value.length === 1 ? [i] : picked.value.filter((n) => n !== i)
  else picked.value = [...picked.value, i].sort((a, b) => a - b)
  wordTargets.value = true
  message.value = p.value.id === 'loans' && i === 3 ? '百分比单独绘图' : ''
  run(true)
}
function search() {
  if (!filter.value.trim()) {
    message.value = '请输入字段、日期或记录值'
    return
  }
  const hit = lookup(props.panels, panelIndex.value, filter.value)
  if (!hit) {
    message.value = '本地八个面板中没有匹配项'
    return
  }
  picked.value = []
  select(hit.panel, hit.row)
  if (hit.columns.length) picked.value = hit.columns
  reading.value = true
  takeValues.value = hit.values
  wordTargets.value = true
  message.value = '已定位 · ' + p.value.title
  run()
}
function chooseTerm(which: number, i: number, value: boolean, e: MouseEvent) {
  const multi = e.shiftKey || e.ctrlKey || e.metaKey
  if (!multi && window.getSelection()?.toString().trim()) return
  index.value = which
  takeValues.value = value
  if (i) {
    if (multi) {
      toggle(i)
      return
    }
    picked.value = [i]
  } else if (p.value.id === 'loans') picked.value = [1, 2]
  message.value = '已定位 · ' + row.value.key
  run()
}
function readSelection(e: MouseEvent) {
  if (e.shiftKey || e.ctrlKey || e.metaKey) return
  const selection = window.getSelection(),
    term = selection?.toString().trim()
  if (
    !term ||
    !selection?.anchorNode ||
    !(e.currentTarget as HTMLElement).contains(selection.anchorNode)
  )
    return
  filter.value = term.slice(0, 80)
  search()
}
let grabbing = -1,
  lastX = 0,
  lastY = 0
function startOrbit(e: PointerEvent) {
  if (task.zoom < 1.2 || e.button !== 0) return
  grabbing = e.pointerId
  lastX = e.clientX
  lastY = e.clientY
  frame.value?.setPointerCapture(grabbing)
}
function orbit(e: PointerEvent) {
  if (e.pointerId !== grabbing) return
  task.spin += (e.clientX - lastX) * 0.013
  task.tilt = Math.min(1.34, Math.max(0, task.tilt + (e.clientY - lastY) * 0.009))
  lastX = e.clientX
  lastY = e.clientY
}
function closeUp() {
  task.zoom = task.zoom === 1.12 ? 1.95 : 1.12
  if (task.skip) {
    task.skip = false
    task.paused = false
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
watch(
  () => props.sleeping,
  (value) => (task.sleeping = !!value),
  { immediate: true },
)
watch(task, () => engine?.wake(), { flush: 'post' })
watch(
  () => props.panels,
  () => {
    reading.value = false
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
    engine = hunt(canvas.value!, frame.value!, task, (n) => (stage.value = n), unavailable, collect)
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
      <div class="controls">
        <button class="switchText" @click="switchText">{{ reading ? '字段核对' : '跨行抓取' }}</button>
        <template v-if="!failed">
          <button v-if="!reading" @click="changeGrip" aria-label="切换抓取方式" :aria-pressed="paired">
            {{ paired ? '单侧抓取' : '双侧抓取' }}
          </button>
          <button @click="task.paused = !task.paused" :disabled="task.skip">
            {{ task.paused ? '继续' : '暂停' }}
          </button>
          <button @click="task.speed = task.speed === 1 ? 2 : 1" aria-label="切换抓取速度">
            {{ task.speed }}×
          </button>
          <button @click="skip">跳过</button><button @click="run(true)">回放</button
          ><button @click="closeUp">{{ task.zoom > 1.2 ? '还原' : '近观' }}</button></template
        >
      </div>
      <button class="exact" @click="emit('analyse', panelIndex, index)">精确分析 ↗</button>
    </div>
    <div
      class="arena"
      :class="{
        paired: paired && !reading,
        patrol: reading,
        macro: task.zoom > 1.2 && !task.skip && !failed,
      }"
      ref="frame"
      @pointerdown="startOrbit"
      @pointermove="orbit"
      @lostpointercapture="grabbing = -1"
    >
      <span class="lens" v-if="task.zoom > 1.2 && !task.skip && !failed"
        >拖动旋转视角　·　点还原查看读数</span
      >
      <div v-if="reading" class="record transcript" :inert="task.zoom > 1.2 && !task.skip && !failed">
        <div class="eyebrow">
          {{ p.excel ? '首表' : '课堂样本' }}　/　{{ p.title }}　·　点选文字或数值<span class="hint"
            >，按住 Shift 可多选</span
          >
        </div>
        <div class="fields" @mousedown.shift.prevent @mouseup="readSelection">
          <p
            v-for="entry in paragraphs"
            :key="entry.point.line"
            :class="{
              current: entry.index === index,
              scanned: completed.includes(entry.point.line),
              long: entry.point.line > 999,
            }"
          >
            <button
              class="lineNo"
              :aria-label="'查看源记录 ' + entry.point.line"
              @click="emit('inspect', p, entry.index)"
            >
              {{ String(entry.point.line).padStart(2, '0') }}
            </button>
            <template v-for="part in entry.parts" :key="part.i">
              <template v-if="part.i"
                >{{ part.i === 1 ? '　' : '，'
                }}<button
                  class="term"
                  :aria-pressed="columns.includes(part.i)"
                  :data-record="entry.point.line"
                  :data-hook="part.grab === 'name' ? part.i : undefined"
                  @click="chooseTerm(entry.index, part.i, false, $event)"
                >
                  {{ part.name }}
                </button>
              </template>
              <button
                class="number"
                :data-record="entry.point.line"
                :data-hook="part.grab === 'value' ? part.i : undefined"
                @click="chooseTerm(entry.index, part.i, true, $event)"
              >
                {{ part.value }}{{ part.unit }}
              </button>
            </template>
          </p>
        </div>
      </div>
      <div v-else class="record" :inert="task.zoom > 1.2 && !task.skip && !failed">
        <div class="eyebrow">01　/　{{ p.excel ? '首表' : '模拟' }} · {{ row.line }}　点选字段</div>
        <h2>{{ p.title }}</h2>
        <div class="fields" :class="{ words: wordTargets && !paired }">
          <button
            v-for="(label, i) in labels"
            :key="label"
            @click="toggle(i)"
            :aria-pressed="columns.includes(i)"
            :title="i ? names[i] + ' · 点选加入或移出抓取' : '重新抓取当前记录'"
          >
            <span :data-hook="hooks[i].word ? i : undefined">{{ label }}</span>
            <b :data-hook="hooks[i].value ? i : undefined" :data-side="paired ? 'right' : undefined">{{
              records[i]
            }}</b>
          </button>
        </div>
      </div>
      <div class="dock"></div>
      <div class="outcome" :inert="task.zoom > 1.2 && !task.skip && !failed">
        <div class="eyebrow">
          <span v-if="lastRead">{{ lastRead.key }}</span
          ><span v-else>02</span>　/　{{ computedLoan ? '新增占比' : '字段取值' }}
        </div>
        <strong :class="{ ratio: computedLoan }">{{
          stage >= 4 || task.skip || reversed || lastRead ? result : '等待读取'
        }}</strong>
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
            <g v-if="reading" class="landings" aria-hidden="true" pointer-events="none">
              <circle :data-landing="r.line + '/0'" cy="128" r="2" />
              <circle
                v-for="(col, k) in series.series"
                :key="col"
                :data-landing="r.line + '/' + (col + 1)"
                :cx="series.barX(k) + series.barWidth / 2"
                :cy="series.y(0)"
                :fill="colors[col]"
                r="3"
              />
            </g>
            <g v-if="ready || (reading && completed.includes(r.line))" :key="task.revision">
              <rect
                v-for="(col, k) in series.series"
                class="bar"
                :class="{
                  instant: task.skip || reversed,
                  stopped: task.paused,
                  context: reading && completed.length && !completed.includes(r.line),
                }"
                :style="{ animationDelay: i * 0.028 + 's', transformOrigin: '0 ' + series.y(0) + 'px' }"
                :x="series.barX(k)"
                :y="Math.min(series.y(r.values[col]), series.y(0))"
                :height="Math.abs(series.y(r.values[col]) - series.y(0))"
                :width="series.barWidth"
                :fill="colors[col]"
              />
            </g>
            <circle
              v-if="reversed && i + series.start === index"
              class="probe"
              :cx="((0.5 - series.series.length / 2) * 157) / series.pts.length / series.series.length"
              :cy="series.y(r.values[series.series[0]])"
              r="4.4"
              stroke="#ff9096"
              fill="#121115"
            />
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
        <path class="route" v-for="part in payload" :stroke="colors[Math.max(0, part.i - 1)]" />
      </svg>
      <svg class="filaments" aria-hidden="true"><path v-for="part in payload" class="silk" /></svg>
      <canvas v-if="!failed" ref="canvas" aria-hidden="true" />
      <span
        class="cargo"
        v-for="part in payload"
        :style="{ background: colors[Math.max(0, part.i - 1)] }"
        aria-hidden="true"
        >{{ part.text }}</span
      >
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
        failed
          ? '静态图表'
          : task.skip
            ? '已显示结果'
            : task.paused
              ? '已暂停'
              : (reading && stage < 4 ? completed.length + '/' + paragraphs.length + ' · ' : '') +
                steps[stage]
      }}</span>
      <button @click="emit('inspect', p, index)">核对源记录 ↗</button>
    </div>
  </section>
</template>
<style scoped>
.spider {
  background: #121115;
  color: #e2eaea;
  border-radius: 12px;
  overflow: clip;
  --amber: #ff9096;
  --muted: #c5bcc0;
  --rule: #eedde02b;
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
  color: #ff8387;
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
  background: #ff8589;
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
  color: #ebe8e8;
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
  background: #1e1b20;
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
.landings circle {
  opacity: 0;
}
.landings .arrived {
  opacity: 1;
  stroke: #f1ffff;
  stroke-width: 0.8;
}
.bar.context {
  opacity: 0.53;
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
.paired .record {
  grid-column: 1/3;
  grid-row: 1;
  width: 73%;
}
.paired .dock {
  grid-column: 2;
  grid-row: 1;
  margin-left: 22%;
}
.paired .fields button {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--reach, 195px);
  border: 0;
  position: relative;
}
.paired .fields button:before,
.paired .fields button:after {
  content: '';
  position: absolute;
  bottom: 0;
  height: 1px;
  width: calc(50% - var(--reach, 195px) / 2);
  background: var(--rule);
}
.paired .fields button:after {
  right: 0;
}
.paired .fields span {
  max-width: 100%;
  justify-self: end;
  text-align: right;
}
.paired .fields b {
  justify-self: start;
  text-align: left;
}
.paired .fields button:hover b:not(.caught) {
  color: var(--amber);
  box-shadow: none;
  background: none;
}
.paired .fields button:hover span:not(.caught) {
  color: var(--amber);
}
.paired .fields .caught {
  position: relative;
  z-index: 2;
}
.paired .fields b.caught {
  color: #061c23;
  background: #f9e9dc;
  box-shadow: 0 0 0 3px #f9e9dc;
}
.paired .outcome {
  grid-column: 3;
  grid-row: 1;
}
.paired .filaments.paths {
  opacity: 0.45;
}
@media (max-width: 880px) {
  .paired .record {
    width: 100%;
  }
  .paired .dock {
    grid-column: 1/3;
    margin: 30px 0 0;
  }
  .paired .outcome {
    grid-column: 1/3;
    grid-row: 2;
  }
  .paired .fields button {
    gap: var(--reach, 95px);
  }
  .paired:before,
  .paired:after {
    left: 50%;
    top: 32%;
  }
}
.macro {
  touch-action: none;
  cursor: grab;
}
.macro:active {
  cursor: grabbing;
}
.macro .outcome,
.macro .record,
.macro .filaments,
.macro .cargo {
  visibility: hidden;
}
.lens {
  position: absolute;
  bottom: 9px;
  right: 14px;
  z-index: 3;
  background: #09131dcc;
  color: #c3dadf;
  padding: 4px;
  font-size: 12px;
}
.fields :is(span, b),
.outcome {
  position: relative;
  z-index: 2;
}
.cargo {
  z-index: 3;
}
.probe.touched {
  fill: #ff9096;
  stroke: #fff;
  stroke-width: 1.5;
}
.patrol .transcript {
  grid-area: 1/1/2/3;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  width: 78%;
  padding: 22px 0 6px;
}
.patrol .dock {
  grid-area: 1/2/2/3;
  justify-self: center;
  margin-left: 42%;
}
.patrol .outcome {
  grid-area: 1/3/2/4;
}
.patrol .fields {
  display: grid;
  align-content: space-evenly;
  flex: 1;
  gap: 10px;
  user-select: text;
}
.transcript p {
  position: relative;
  margin: 0;
  padding-left: 3.4em;
  line-height: 2.15;
  font-size: clamp(14px, 1.16vw, 20px);
  color: #89a2b0;
}
.transcript .fields button {
  /* The contact and its ink must switch in the same frame, including on release. */
  transition: none;
  display: inline;
  position: relative;
  z-index: 2;
  width: auto;
  min-height: 0;
  line-height: 1.45;
  border: 0;
  vertical-align: baseline;
  user-select: text;
  overflow-wrap: anywhere;
  margin: 0;
  padding: 0;
  font-size: inherit;
  text-shadow:
    0 0 4px #06111b,
    0 1px 4px #06111b;
}
.transcript .fields .lineNo {
  position: absolute;
  left: 0;
  top: 0.36em;
  font:
    12px/1.6 Consolas,
    monospace;
  color: #afadb1;
}
.transcript .number {
  font-family: Consolas, monospace;
}
.transcript .fields .term[aria-pressed='true']:not(.caught):not(.taken) {
  color: #ebe8e8;
  border-bottom: 1px dotted #be6370;
}
.transcript .fields .number {
  color: #d3dfea;
}
.transcript .fields .term + .number {
  margin-left: 0.28em;
}
.transcript .fields button:not(.caught) {
  background-color: #121115d9;
}
.transcript .current .lineNo,
.transcript .current .lineNo + .number:not(.caught) {
  color: var(--amber);
}
.transcript .fields button:hover:not(.caught) {
  color: var(--amber);
}
.transcript .fields button.taken {
  border-color: transparent;
  color: #ff9999;
}
.transcript .fields button.caught,
.transcript .fields button.caught:hover {
  background: var(--amber);
  color: #06111b;
  text-shadow: none;
  box-shadow: 0 0 0 2px var(--amber);
}
.transcript .scanned:after {
  content: '✓';
  color: #ff9999;
  margin-left: 0.5em;
  position: absolute;
}
.patrol .paths {
  opacity: 0.3;
}
.patrol:before,
.patrol:after {
  left: 55%;
  width: 12vw;
}

.patrol .cargo {
  font-size: 13px;
}
.controls .switchText {
  color: #ff8387;
}
@media (max-width: 880px) {
  .patrol {
    height: auto;
    min-height: clamp(300px, calc(100svh - 392px), 537px);
    grid-template-rows: auto minmax(120px, auto);
  }
  .patrol .hint {
    display: none;
  }
  .patrol .transcript {
    width: 100%;
    padding: 10px 0 4px;
  }
  .patrol .fields {
    min-height: 155px;
    gap: 5px;
  }
  .patrol .outcome {
    grid-area: 2/1/3/3;
  }
  .patrol .dock {
    grid-area: 1/1/2/3;
    align-self: end;
    justify-self: center;
    margin: 0 0 8px;
  }
  .transcript p {
    font-size: 12px;
    line-height: 1.7;
    padding-left: 2em;
  }
  .transcript .fields .lineNo {
    top: 0;
    font-size: 11px;
  }
  .patrol:before,
  .patrol:after {
    display: none;
  }
  .patrol .cargo {
    font-size: 11px;
  }
  .transcript .scanned:after {
    display: none;
  }
}
.transcript .fields p.long {
  padding-left: 3.5em;
}
.transcript .fields .number,
.transcript .fields .term {
  line-height: 1.36;
}
.transcript .fields .term[aria-pressed='false'] {
  opacity: 0.85;
}
.transcript .fields .number {
  white-space: normal;
}
.transcript .fields p:not(.current) .lineNo {
  color: #a2b8c7;
}
.transcript .fields button:focus-visible {
  outline: 1px solid var(--amber);
}
.transcript .fields button.taken {
  border-bottom: 1px solid #92ceba;
}
</style>
