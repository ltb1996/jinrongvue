<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import type { Panel } from './data'
import { delta } from './decimal'
import { fmt, rowName, loanRate } from './analysis'
const props = defineProps<{
  p: Panel
  pair: [number, number]
  field: number
  trial?: number[]
  progress: number
  probe: boolean
}>()
const emit = defineEmits<{ pick: [i: number]; span: [i: number, j: number]; field: [key: number] }>()
const box = ref<HTMLDivElement>(),
  width = ref(750),
  height = ref(300)
let observer: ResizeObserver
onMounted(() => {
  observer = new ResizeObserver(([e]) => {
    width.value = Math.max(210, e.contentRect.width)
    height.value = Math.max(130, e.contentRect.height)
  })
  observer.observe(box.value!)
})
onBeforeUnmount(() => observer.disconnect())
const loans = computed(() => props.p.id === 'loans')
const rows = computed(() =>
  props.p.points.map((r, i) => ({
    ...r,
    i,
    values: i === props.pair[1] && props.trial ? props.trial : r.values,
  })),
)
const active = (i: number) => props.pair[1] === i
const picked = (i: number) => props.pair.includes(i)
const rank = computed(() => rows.value.slice().sort((a, b) => b.values[0] - a.values[0]))
const series = computed(() => (loans.value || props.p.id === 'traffic' ? [0, 1] : [props.field]))
const loose = computed(() => props.p.id === 'cash' || props.p.id === 'balances')
const list = computed(() =>
  loose.value
    ? rows.value.slice(Math.max(0, Math.min(props.pair[1] - 3, rows.value.length - 7))).slice(0, 7)
    : rows.value,
)
const scale = computed(() => {
  const values = list.value.flatMap((r) => r.values.slice(0, loans.value ? 2 : undefined))
  const low = Math.min(0, ...values),
    high = Math.max(0, ...values)
  const span = high - low || 1,
    top = 23,
    h = height.value - 56
  const y = (n: number) => top + h * (1 - (n - low) / span)
  const inset = width.value < 450 ? 24 : 39
  const x = (i: number) =>
    list.value.length > 1
      ? inset + (i * (width.value - inset * 2)) / (list.value.length - 1)
      : width.value / 2
  return { x, y, low, high, base: y(0), top, h }
})
const line = (col: number, level = 1) =>
  list.value
    .map((r, i) => (i ? 'L' : 'M') + scale.value.x(i) + ' ' + scale.value.y(r.values[col] * level))
    .join(' ')
const fill = (col: number) =>
  line(col) +
  ' L' +
  scale.value.x(list.value.length - 1) +
  ' ' +
  scale.value.base +
  ' H' +
  scale.value.x(0) +
  ' Z'
const total = computed(() => rows.value.reduce((s, x) => s + x.values[0], 0))
const start = ref(-1),
  end = ref(-1)
const nearest = (e: PointerEvent) =>
  list.value.reduce(
    (best, r, i) =>
      Math.abs(scale.value.x(i) - e.clientX + box.value!.getBoundingClientRect().left) <
      Math.abs(scale.value.x(best) - e.clientX + box.value!.getBoundingClientRect().left)
        ? i
        : best,
    0,
  )
function down(e: PointerEvent) {
  if (e.button !== 0 || !e.isPrimary) return
  ;(e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId)
  start.value = end.value = nearest(e)
}
function drag(e: PointerEvent) {
  if (start.value >= 0 && e.isPrimary) end.value = nearest(e)
}
function up(e: PointerEvent) {
  if (start.value < 0 || !e.isPrimary) return
  const a = list.value[start.value].i,
    b = list.value[nearest(e)].i
  start.value = end.value = -1
  if (a === b) emit('pick', b)
  else emit('span', a, b)
}
const split = computed(
  () =>
    props.p.id === 'trades' ||
    props.p.id === 'products' ||
    props.p.id === 'radar' ||
    props.p.id === 'clients',
)
const net = computed(() => rows.value[props.pair[1]].values)
const axis = (n: number) => (100 * (n - scale.value.low)) / (scale.value.high - scale.value.low || 1)
const cashY = (value: number, k: number) => {
  const values = list.value.map((r) => r.values[k]),
    min = Math.min(0, ...values),
    max = Math.max(0, ...values)
  return 4 + (40 * (max - value)) / (max - min || 1)
}
const maxNet = computed(() =>
  Math.max(1, ...net.value.map(Math.abs), Math.abs(net.value[0] - net.value[1])),
)
</script>
<template>
  <div class="chart" ref="box" :class="[p.id, { split, stream: progress === 5 }]" :aria-label="p.title">
    <template v-if="p.id === 'products' || p.id === 'clients' || p.id === 'radar'">
      <button
        v-for="r of p.id === 'products' ? rank : rows"
        :key="r.line"
        :data-chart-row="r.i"
        :class="{ hot: active(r.i), chosen: picked(r.i), probe: probe && active(r.i) }"
        @click="emit('pick', r.i)"
      >
        <span>{{ r.key }}</span>
        <div v-if="p.id === 'radar'" class="bridge">
          <i
            :style="{ left: axis(r.values[0]) + '%', width: axis(r.values[1]) - axis(r.values[0]) + '%' }"
          ></i>
        </div>
        <div v-else class="track"><i :style="{ width: axis(r.values[0]) + '%' }"></i></div>
        <b
          >{{ fmt(r.values[0]) }}<template v-if="p.id === 'radar'"> → {{ fmt(r.values[1]) }}</template></b
        >
      </button>
    </template>
    <template v-else-if="p.id === 'trades'">
      <svg class="segments" viewBox="0 0 220 220">
        <circle
          v-for="(r, i) of rows"
          :key="i"
          cx="110"
          cy="110"
          r="85"
          fill="none"
          pathLength="100"
          :stroke="['#eb3746', '#fbaa67', '#ddd'][i]"
          :stroke-dasharray="(100 * r.values[0]) / total + ' 100'"
          :stroke-dashoffset="(-100 * rows.slice(0, i).reduce((n, x) => n + x.values[0], 0)) / total"
          :stroke-width="active(i) ? 31 : 19"
          transform="rotate(-90 110 110)"
          @click="emit('pick', i)"
        />
        <text x="110" y="110" style="font-size: 24px">{{ fmt(total) }}</text>
        <text x="110" y="132">三项合计</text>
      </svg>
      <div>
        <button
          v-for="r of rows"
          :key="r.i"
          :data-chart-row="r.i"
          :class="{ hot: active(r.i), probe: probe && active(r.i) }"
          @click="emit('pick', r.i)"
        >
          {{ r.key }} <b>{{ ((100 * r.values[0]) / total).toFixed(2) }}%</b>
        </button>
      </div>
    </template>
    <template v-else-if="p.id === 'balances'">
      <div
        class="diverge"
        :class="{ probe: probe && i === 3 }"
        :data-chart-field="i"
        v-for="(value, i) of [...net, net[0] - net[1]]"
        :key="i"
      >
        <span>{{ p.columns[i] || '计算差额' }}</span>
        <div>
          <i
            :style="{
              left: 50 + 50 * Math.min(0, value / maxNet) + '%',
              width: 50 * Math.abs(value / maxNet) + '%',
            }"
          ></i>
        </div>
        <b>{{ i === 3 ? delta(net[0], net[1]) : fmt(value) }}</b>
      </div>
    </template>
    <template v-else-if="p.id === 'cash'">
      <button
        v-for="(col, k) of p.columns"
        :key="k"
        class="cashline"
        :data-chart-field="k"
        :class="{ hot: k === field, probe: probe && k === field }"
        @click="emit('field', k)"
      >
        <span>{{ col }}</span>
        <svg :viewBox="'0 0 240 48'" preserveAspectRatio="none">
          <g v-for="(r, i) of list" :key="r.i" @click.stop="emit('pick', r.i)">
            <rect
              :x="(i * 240) / list.length"
              :width="240 / list.length"
              height="48"
              fill="transparent"
            />
            <path
              :d="
                'M' + ((i + 0.5) * 240) / list.length + ' ' + cashY(0, k) + ' V' + cashY(r.values[k], k)
              "
              :stroke="active(r.i) ? '#ff4350' : '#8b8d91'"
              stroke-width="12"
            />
          </g></svg
        ><b>{{ fmt(net[k]) }}</b>
      </button>
    </template>
    <svg
      v-else
      class="scope"
      :width="width"
      :height="height"
      @pointerdown.prevent="down"
      @pointermove="drag"
      @pointerup="up"
      @pointercancel="start = -1"
      @lostpointercapture="start = -1"
    >
      <defs>
        <linearGradient id="ember" x2="0" y2="1">
          <stop stop-color="#fa283c" stop-opacity=".58" />
          <stop offset="1" stop-color="#b30018" stop-opacity=".01" />
        </linearGradient>
        <linearGradient id="ash" x2="0" y2="1">
          <stop stop-color="#e6e7e9" stop-opacity=".13" />
          <stop offset="1" stop-color="#bbb" stop-opacity="0" />
        </linearGradient>
        <pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".7" fill="#ffc4bc" opacity=".55" />
        </pattern>
      </defs>
      <g stroke="#fff" stroke-opacity=".13" stroke-dasharray="1 5">
        <path v-for="i in 5" :key="i" :d="'M0 ' + (scale.top + (scale.h * (i - 1)) / 4) + 'h' + width" />
      </g>
      <path :d="'M0 ' + scale.base + 'h' + width" stroke="#666" />
      <g v-for="(r, i) in list" :key="r.i" :transform="'translate(' + scale.x(i) + ' 0)'">
        <path
          :d="'M0 15V' + (height - 25)"
          :stroke="picked(r.i) ? '#fb6370' : '#ddd'"
          :stroke-opacity="picked(r.i) ? 0.45 : 0.14"
          stroke-dasharray="3 4"
        />
        <rect
          v-if="picked(r.i)"
          x="-14"
          y="8"
          width="28"
          :height="height - 36"
          fill="#ff3b44"
          opacity=".055"
        />
      </g>
      <g v-for="k in series" :key="k" :class="{ muted: !loans && k !== field }">
        <path :d="fill(k)" :fill="k ? 'url(#ember)' : 'url(#ash)'" />
        <path v-if="k" :d="fill(1)" fill="url(#mesh)" />
        <g v-if="loans" fill="none" :stroke="k ? '#ff3242' : '#d0d2d7'" :opacity="k ? 0.44 : 0.16">
          <path v-for="n in 18" :key="n" :d="line(k, 1 - n * 0.024)" stroke-width=".65" />
        </g>
        <path
          :d="line(k)"
          fill="none"
          :stroke="k ? '#ff3542' : '#e3e5eb'"
          :stroke-width="k ? 3 : 1.6"
          class="signal"
          pathLength="1"
        />
        <g
          v-for="(r, i) in list"
          :key="r.line"
          :transform="'translate(' + scale.x(i) + ' ' + scale.y(r.values[k]) + ')'"
        >
          <circle v-if="active(r.i)" r="10" fill="none" :stroke="k ? '#ff414a' : 'white'" opacity=".65" />
          <circle
            :data-chart-row="r.i"
            :data-chart-field="k"
            :class="{ probe: probe && active(r.i) && k === (loans ? 1 : field) }"
            r="4"
            :fill="k ? '#ff414a' : '#fff'"
            stroke="#18181a"
            stroke-width="1.5"
          />
          <text
            v-if="loans || (k === field && width > 440 && fmt(r.values[k]).length < 9)"
            :y="loans && k && Math.abs(scale.y(r.values[0]) - scale.y(r.values[1])) < 18 ? 17 : -11"
            :fill="k ? '#ff7980' : '#fff'"
          >
            {{ fmt(r.values[k]) }}
          </text>
        </g>
      </g>
      <g
        v-for="(r, i) in list"
        :key="i"
        role="button"
        :aria-label="'定位' + rowName(p, r)"
        tabindex="0"
        @keydown.enter="emit('pick', r.i)"
        @keydown.space.prevent="emit('pick', r.i)"
        :transform="'translate(' + scale.x(i) + ' 0)'"
      >
        <rect x="-20" width="40" :height="height" fill="transparent" />
        <text :y="height - 5" :fill="picked(r.i) ? '#ff6670' : '#bfc0c2'">
          {{ loans ? rowName(p, r) : width < 540 ? '#' + r.line : r.key.slice(5) }}
        </text>
        <title>
          {{ r.key }}　{{ r.values.slice(0, 2).join(' / ') }}
          {{ loans ? loanRate(r.values[0], r.values[1])?.precise + '%' : '' }}
        </title>
      </g>
      <rect
        v-if="start >= 0"
        :x="scale.x(Math.min(start, end)) - 15"
        width="1"
        :style="{ width: Math.abs(scale.x(start) - scale.x(end)) + 30 + 'px' }"
        :height="height - 22"
        fill="#ff5262"
        opacity=".2"
      />
    </svg>
  </div>
</template>
<style scoped>
.chart {
  position: relative;
  height: 100%;
  overflow: visible;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  font-size: clamp(12px, 1.1vw, 16px);
  font-variant-numeric: tabular-nums;
}
.scope {
  position: absolute;
  inset: 0;
  cursor: crosshair;
  touch-action: none;
  user-select: none;
}
text {
  font:
    600 13px 'Segoe UI',
    'Microsoft YaHei',
    sans-serif;
  text-anchor: middle;
  paint-order: stroke;
  stroke: #111114;
  stroke-width: 3;
  stroke-linejoin: round;
}
text:not([fill]) {
  fill: #edeceb;
}
.touched {
  color: #fff;
  background: #5a1c26;
}
.scope .touched {
  stroke: white;
  stroke-width: 4;
  r: 7px;
}
.muted {
  opacity: 0.58;
}
.signal {
  stroke-linejoin: round;
}
.stream .signal {
  stroke-dasharray: 1;
  animation: draw 0.86s ease-out;
}
@keyframes draw {
  from {
    stroke-dashoffset: 1;
  }
}
button,
.diverge {
  display: grid;
  grid-template-columns: 25% 1fr minmax(21%, max-content);
  align-items: center;
  text-align: left;
  gap: 3%;
  min-height: 0;
  flex: 1;
  border-bottom: 1px solid #ffffff13;
  color: #d0d0d4;
}
b {
  text-align: right;
  font:
    600 1.06em Consolas,
    monospace;
  overflow-wrap: anywhere;
  max-width: 14em;
}
button:hover,
button.hot,
.diverge:last-child {
  color: var(--red);
}
.track,
.bridge,
.diverge div {
  height: 10px;
  background: #ffffff0c;
  position: relative;
}
.track i,
.diverge i {
  display: block;
  height: 100%;
  background: repeating-linear-gradient(90deg, #999ba0 0 3px, transparent 3px 5px);
}
.clients .track {
  height: 22%;
  min-height: 9px;
}
.clients .track i {
  background: #adb0ba;
}
.chosen .track i,
.diverge:last-child i {
  background: #ee3744;
}
.bridge {
  height: 1px;
  background: #555;
}
.bridge i {
  display: block;
  position: absolute;
  height: 2px;
  background: #fb4450;
}
.bridge i:before,
.bridge i:after {
  content: '';
  position: absolute;
  width: 10px;
  height: 10px;
  background: #eee;
  border-radius: 50%;
  top: -4px;
  left: -4px;
}
.bridge i:after {
  background: #ff3542;
  right: -4px;
  left: auto;
}
.trades {
  flex-direction: row;
  align-items: center;
}
.trades svg {
  height: 98%;
  width: 48%;
  cursor: pointer;
}
.trades > div {
  width: 46%;
}
.trades button {
  display: flex;
  width: 100%;
  justify-content: space-between;
  padding: 1em 0;
}
.diverge i {
  position: absolute;
  background: #a7a7aa;
}
.diverge div:before {
  content: '';
  position: absolute;
  height: 300%;
  top: -100%;
  left: 50%;
  width: 1px;
  background: #ddd;
}
.cashline svg {
  width: 100%;
  height: 85%;
  min-height: 0;
}
.cashline {
  grid-template-columns: 37% 1fr 26%;
}
.cashline svg {
  height: 72%;
}
@media (max-width: 650px) {
  text {
    font-size: 11px;
  }
  .chart {
    font-size: 12px;
  }
  .trades button {
    padding: 0.6em 0;
  }
}
</style>
