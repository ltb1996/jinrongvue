<script setup lang="ts">
import { computed, ref, reactive, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useShow, useSequence } from '../exhibition'
import type { Panel } from './data'
import { initialPair, study, loanRate, fmt, sourceType, rowName, columnKeys } from './analysis'
import { hunt, type Task } from '../spider/hunt'
import SignalPlot from './SignalPlot.vue'
import calcSource from './analysis.ts?raw'
import plotSource from './SignalPlot.vue?raw'
const props = defineProps<{ panel: Panel; row?: number; sleeping: boolean }>()
const emit = defineEmits<{ inspect: [p: Panel, i: number]; explore: [i: number]; sync: [i: number] }>()
const p = computed(() => props.panel)
const pair = ref(initialPair(props.panel, props.row)),
  field = ref(p.value.id === 'cash' ? 3 : 0)
const current = computed(() => pair.value[1]),
  loan = computed(() => p.value.id === 'loans')
const report = computed(() => study(p.value, pair.value, field.value))
const many = computed(() => p.value.id === 'cash' || p.value.id === 'balances')
const arena = ref<HTMLElement>(),
  canvas = ref<HTMLCanvasElement>(),
  dialog = ref<HTMLDialogElement>()
const trails = ref<string[]>([])
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const task = reactive<Task>({
  revision: 0,
  paused: false,
  skip: reduce.matches,
  speed: 1.25,
  zoom: 1,
  idle: true,
  lamps: true,
})
const stage = ref(6),
  seen = ref<number[]>([]),
  error = ref(false),
  focus = ref<number>(),
  manual = ref(0)
const probe = ref(false)
const codeOpen = ref(false),
  trial = ref(false),
  draft = ref([0, 0])
const bad = computed(() =>
  draft.value.some((n, i) => !Number.isFinite(n) || n < (i ? 0 : 1) || n > 9999),
)
const simulation = computed(() => (trial.value && !bad.value ? draft.value : undefined))
const simRate = computed(() =>
  simulation.value ? loanRate(...(simulation.value as [number, number])) : null,
)
const original = computed(() => p.value.points[current.value])
const matrix = computed(() =>
  report.value.rows.map((index) => {
    const r = p.value.points[index]
    const fields = report.value.fields
    const tokens = [{ key: 0, text: rowName(p.value, r), value: true }]
    for (const k of fields) {
      if (p.value.id !== 'trades' && p.value.id !== 'products' && p.value.id !== 'clients')
        tokens.push({ key: 1 + k * 2, text: p.value.columns[k], value: false })
      tokens.push({ key: 2 + k * 2, text: fmt(r.values[k]), value: true })
    }
    return { index, r, tokens, rate: loan.value ? loanRate(r.values[0], r.values[1]) : null }
  }),
)
const cargo = computed(() => matrix.value.flatMap((m) => m.tokens))
const band = computed(() => {
  const values = matrix.value.map((m) => m.rate?.percent ?? 0)
  const low = Math.floor(Math.min(...values) + 0.5) - 0.5
  const high = Math.floor(Math.max(...values) + 0.5) + 0.5
  return { low, high, positions: values.map((n) => (100 * (n - low)) / (high - low)) }
})
const live = computed(() => !task.idle && stage.value !== 6)
let engine: ReturnType<typeof hunt> | undefined
function fail() {
  engine?.destroy()
  engine = undefined
  error.value = true
  task.skip = true
  task.idle = true
  stage.value = 6
}
onMounted(() => {
  if (task.skip) return
  try {
    engine = hunt(
      canvas.value!,
      arena.value!,
      task,
      (n) => {
        stage.value = n
        if (n === 6) {
          task.singleStep = false
          task.idle = true
        }
      },
      fail,
      (lines) => (seen.value = lines),
    )
  } catch {
    fail()
  }
})
onBeforeUnmount(() => engine?.destroy())
watch(
  () => props.sleeping,
  (v) => (task.sleeping = v || !!dialog.value?.open),
  { immediate: true },
)
watch(task, () => engine?.wake(), { flush: 'post' })
// Routes run from the actual operands to their marks, in local CSS pixels.
// Layout is read once per transfer. A resize resets the hunt and these routes.
watch(
  stage,
  (step) => {
    trails.value = []
    const host = arena.value
    if (!host || step !== 5 || task.skip) return
    const rect = host.getBoundingClientRect()
    const mid = (el: Element) => {
      const r = el.getBoundingClientRect()
      return [r.x + r.width * 0.5 - rect.x, r.y + r.height * 0.5 - rect.y]
    }
    for (const m of matrix.value)
      for (const column of report.value.fields) {
        const start = host.querySelector('[data-landing="' + m.r.line + '/' + (2 + column * 2) + '"]')
        const end =
          host.querySelector('[data-chart-row="' + m.index + '"][data-chart-field="' + column + '"]') ||
          host.querySelector('[data-chart-row="' + m.index + '"]') ||
          host.querySelector('[data-chart-field="' + column + '"]')
        if (!start || !end) continue
        const [x, y] = mid(start),
          [u, v] = mid(end)
        trails.value.push(
          'M' + x + ' ' + y + ' C' + x + ' ' + (v - 50) + ',' + u + ' ' + (y - 60) + ',' + u + ' ' + v,
        )
      }
  },
  { flush: 'post' },
)
function cancel() {
  probe.value = false
  task.idle = true
  task.paused = false
  task.singleStep = false
  task.revision++
  stage.value = 6
  seen.value = []
  manual.value = 0
}
function begin(single = false, fromChart = false) {
  probe.value = fromChart
  trial.value = false
  focus.value = undefined
  task.paused = false
  task.singleStep = single || task.skip
  task.idle = false
  task.revision++
  seen.value = []
  manual.value = 1
  stage.value = task.skip ? 1 : 0
}
const { running } = useShow()
let demoHunt = false
useSequence(
  13300,
  (n) => {
    if (task.skip || !task.idle || props.sleeping || trial.value) return
    demoHunt = true
    if (loan.value && p.value.points.length === 6) {
      const [a, b] = [
        [4, 5],
        [0, 2],
        [2, 3],
      ][n % 3]
      select(a, b)
    } else begin()
  },
  1300,
)
watch(
  running,
  (on) => {
    if (!on && demoHunt && !document.hidden) {
      cancel()
      demoHunt = false
    }
  },
  { flush: 'sync' },
)
function step() {
  if (!live.value) {
    begin(true)
    return
  }
  if (task.skip) {
    manual.value++
    stage.value = Math.min(6, manual.value)
    if (stage.value === 6) cancel()
    return
  }
  task.singleStep = true
  task.paused = false
}
function pause() {
  task.singleStep = false
  task.paused = !task.paused
}
function select(i: number, j?: number, play = true) {
  cancel()
  trial.value = false
  focus.value = j ?? i
  let a = j == null ? (pair.value[1] === i ? pair.value[0] : pair.value[1]) : i,
    b = j ?? i
  if (a === b && p.value.points.length > 1) a = i ? i - 1 : 1
  if (loan.value && a > b && j != null) [a, b] = [b, a]
  pair.value = [a, b]
  emit('sync', b)
  if (play) begin(false, true)
}
function change(k: number) {
  field.value = k
  begin(false, true)
}
function inspect(i: number) {
  focus.value = i
  emit('inspect', p.value, i)
}
function restore() {
  draft.value = original.value.values.slice(0, 2)
}
function experiment() {
  cancel()
  trial.value = !trial.value
  restore()
}
function closeCode() {
  task.sleeping = props.sleeping
  codeOpen.value = false
}
function code() {
  task.sleeping = true
  codeOpen.value = true
  nextTick(() => dialog.value?.showModal())
}
const lines = computed(() => {
  const extract = (source: string, from: string, to: string) =>
    source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from) + from.length)).trim()
  const id = p.value.id
  const math = loan.value
    ? extract(calcSource, 'export function loanRate', 'export const fmt')
    : calcSource
        .split("case '" + id + "':")[1]
        ?.split("case '")[0]
        ?.trim()
  const selector =
    id === 'cash' || id === 'balances' || id === 'trades'
      ? '<template v-else-if="p.id === \'' + id + '\'">'
      : '<template v-if="p.id'
  const block = plotSource.slice(plotSource.indexOf(selector))
  const render =
    loan.value || id === 'traffic'
      ? extract(plotSource, 'const scale =', 'const start =')
      : block.split(/\n\s*<template v-else|\n\s*<svg v-else/)[0].slice(0, 1400)
  return [math, render]
})
const status = computed(
  () =>
    ['定位原始记录', '靠近目标字段', '逐足锁定', '提取字段', '代入计算', '映射图形', '核对结论'][
      stage.value
    ],
)
const staticSteps = ['选取记录', '核对行号', '辨认字段', '读取原值', '代入计算', '映射图形', '核对结论']
const staticNotes = computed(() => [
  '',
  '查看 ' + matrix.value.map((m) => '#' + m.r.line).join('、') + ' 行，点行号可反查。',
  '本次读取 ' + report.value.fields.map((k) => p.value.columns[k]).join('、') + '。',
  '高亮的是选中的原值。点数字查看它的来源。',
  report.value.calc,
  '根据原值和图示刻度标出位置。下一步查看结论。',
])
// Link each occurrence to its own source row, even when inputs repeat.
const terms = computed(() => {
  const [first, last] = pair.value
  const operands: number[] =
    p.value.id === 'trades'
      ? [0, 1, 2, 0]
      : ['balances', 'radar'].includes(p.value.id)
        ? [last, last]
        : [last, first]
  return report.value.calc.split(/(\s+[−=]\s+)/).map((text, i) => ({
    text,
    row: i % 2 ? undefined : operands[i / 2],
  }))
})
const origin = computed(() =>
  p.value.excel ? '导入原值' : p.value.id === 'traffic' ? '随机样本' : '课堂模拟',
)
</script>
<template>
  <section class="spider terminal" :class="{ running: live, quiet: task.skip }" :data-phase="stage">
    <div
      ref="arena"
      class="arena guided patrol"
      :data-order="p.id === 'clients' || p.id === 'cash' ? 'reverse' : 'forward'"
    >
      <div class="lead-in">
        <div class="locator">
          <span>{{ p.title }}</span
          ><i>/</i>{{ sourceType(p) }} · {{ p.points.length }} {{ p.excel ? '行' : '条' }} <i>/</i>
          {{ p.unit }}
        </div>
        <h1>
          <button @click="begin()">{{ report.question }}</button>
        </h1>
        <div class="strips" :class="p.id">
          <div
            class="strip"
            v-for="m of matrix"
            :key="m.index"
            :class="{ read: seen.includes(m.r.line), located: focus === m.index }"
          >
            <button class="rownum" :aria-label="'核对第 ' + m.r.line + ' 行'" @click="inspect(m.index)">
              #{{ String(m.r.line).padStart(2, '0') }}
            </button>
            <button
              v-for="t of m.tokens"
              :key="t.key"
              :class="{ num: t.value }"
              :data-hook="t.key"
              :data-record="m.r.line"
              @click="inspect(m.index)"
            >
              {{ t.text }}
            </button>
          </div>
        </div>
      </div>
      <div class="hangar" @click="emit('explore', current)">
        <div class="dock"></div>
        <div v-if="task.skip" class="static-face">
          <span>{{ live ? '0' + stage + ' / 05' : error ? '二维视图' : '低动效' }}</span>
          <b>{{ live ? staticSteps[stage] : '字段检索 ↗' }}</b>
        </div>
        <svg v-else viewBox="0 0 240 210" aria-hidden="true">
          <circle
            cx="120"
            cy="105"
            r="86"
            fill="none"
            stroke="#ed5363"
            stroke-opacity=".28"
            stroke-dasharray="1 5"
          />
          <path d="M10 105h28m164 0h28M120 4v24m0 154v24" stroke="#ff5667" stroke-opacity=".6" />
          <circle
            v-for="j in 8"
            :key="j"
            cx="120"
            cy="19"
            :r="live ? 2 : 1.5"
            :transform="'rotate(' + 45 * j + ' 120 105)'"
            fill="#f34e58"
          />
        </svg>
      </div>
      <div class="view">
        <div class="key">
          <template v-if="loan || p.id === 'traffic' || p.id === 'radar'">
            <button
              v-for="(c, k) in p.columns.slice(0, 2)"
              :key="c"
              :class="{ accent: k, selected: p.id === 'traffic' && field === k }"
              @click="p.id === 'traffic' ? change(k) : begin()"
            >
              <i />{{ c }}
            </button>
          </template>
          <span v-else>{{
            p.id === 'balances'
              ? '左负 · 右正　 /　中线为零'
              : p.id === 'cash'
                ? '按行比较 · 点列名切换'
                : p.id === 'products'
                  ? '按户均余额降序'
                  : '点击图形选取记录'
          }}</span>
          <span class="instruction">{{
            loan || p.id === 'traffic'
              ? '拖选两端比较 · 点选定位'
              : p.id === 'radar'
                ? '点选维度核算'
                : ''
          }}</span>
        </div>
        <SignalPlot
          :p="p"
          :field="field"
          :pair="pair"
          :probe="probe"
          :progress="stage"
          :trial="simulation"
          @pick="select($event)"
          @span="(i, j) => select(i, j)"
          @field="change"
        />
        <div class="legend">
          <template v-if="many">
            <button :disabled="!current" @click="select(current - 1)">← 上一行</button>
            <span>源行 {{ original.line }}　/　共 {{ p.points.length }} 条</span>
            <button :disabled="current === p.points.length - 1" @click="select(current + 1)">
              下一行 →
            </button>
          </template>
          <template v-else-if="loan"
            ><span>2024 年 · {{ trial ? '实验副本' : '课件原值' }}</span
            ><button @click="experiment">{{ trial ? '退出实验' : '改数试算 ↗' }}</button></template
          >
          <template v-else
            ><span>{{ report.sub }}</span
            ><button @click="inspect(current)">核对记录 ↗</button></template
          >
        </div>
      </div>
      <aside class="resultPort">
        <template v-if="trial">
          <div class="eyeline">实验副本　/　{{ rowName(p, original) }}</div>
          <div class="figure">{{ simRate ? simRate.integer + '%' : '—' }}</div>
          <div class="edit">
            <label v-for="(label, i) of p.columns.slice(0, 2)" :key="label"
              >{{ label
              }}<input v-model.number="draft[i]" type="number" :min="i ? 0 : 1" max="9999" step="1"
            /></label>
          </div>
          <p role="status">
            {{
              bad
                ? '请填 0 到 9999，余额至少为 1。'
                : draft[1] + ' ÷ ' + draft[0] + ' ≈ ' + simRate?.precise + '%'
            }}
          </p>
          <button class="reset" @click="restore">恢复原始数据 ↺</button>
        </template>
        <template v-else>
          <div class="eyeline">
            <span>{{ report.unit }}</span
            ><span v-if="loan">整数显示</span>
          </div>
          <div class="figure" :class="{ small: report.number.length > 7 }">{{ report.number }}</div>
          <div v-if="loan" class="window" aria-label="四舍五入区间">
            <div class="ruler">
              <i v-for="(x, i) of band.positions" :key="i" :style="{ left: x + '%' }"></i>
            </div>
            <div class="ticks">
              <span>{{ band.low }}%（含）</span>
              <span>{{ band.high - band.low === 1 ? '取整为 ' + (band.low + 0.5) + '% 的区间' : '取整区间对照' }}</span>
              <span>{{ band.high }}%（不含）</span>
            </div>
          </div>
          <div class="work" :class="{ lit: live && stage >= 4 }">
            <template v-if="loan">
              <div v-for="m in matrix" :key="m.r.line" class="sum">
                <button :data-landing="m.r.line + '/0'" @click="inspect(m.index)">
                  {{ rowName(p, m.r) }}
                </button>
                <span :data-landing="m.r.line + '/3'"
                  ><button :data-landing="m.r.line + '/4'" @click="inspect(m.index)">
                    {{ m.r.values[1] }}
                  </button></span
                >
                <span>÷</span>
                <span :data-landing="m.r.line + '/1'"
                  ><button :data-landing="m.r.line + '/2'" @click="inspect(m.index)">
                    {{ m.r.values[0] }}
                  </button></span
                >
                <span>≈</span><button @click="inspect(m.index)">{{ m.rate?.precise }}%</button>
              </div>
            </template>
            <template v-else>
              <div class="calc">
                <template v-for="(term, i) in terms" :key="i"
                  ><button v-if="term.row !== undefined" @click="inspect(term.row)">
                    {{ term.text }}</button
                  ><template v-else>{{ term.text }}</template></template
                >
              </div>
              <div class="sourcePins">
                <button v-for="m in matrix" :key="m.index" @click="inspect(m.index)">
                  <span v-for="t of m.tokens" :key="t.key" :data-landing="m.r.line + '/' + t.key">{{
                    t.key ? '' : many ? '#' + m.r.line : t.text
                  }}</span>
                </button>
              </div>
            </template>
          </div>
          <p class="meaning">{{ report.conclusion }}</p>
        </template>
      </aside>
      <canvas ref="canvas" aria-hidden="true"></canvas>
      <svg class="threads" aria-hidden="true">
        <path v-for="(_, i) of cargo" :key="i" class="silk" />
        <path
          v-for="(d, i) in trails"
          :key="d"
          :d="d"
          pathLength="1"
          class="transfer"
          :style="{
            animationDelay: i * 40 + 'ms',
            animationPlayState: task.paused ? 'paused' : 'running',
          }"
        />
      </svg>
      <span
        v-for="(t, i) of cargo"
        :key="i"
        class="cargo"
        :class="{ amount: t.value }"
        aria-hidden="true"
        >{{ t.text }}</span
      >
    </div>
    <div class="console-foot">
      <div class="commands">
        <button v-if="task.skip" class="execute" @click="step">
          {{ live ? '下一步 ▸' : '单步 ▸' }}
        </button>
        <button v-else class="execute" @click="live && !task.skip ? pause() : begin()">
          <span>{{ live && !task.skip && !task.paused ? 'Ⅱ' : '▶' }}</span
          >{{ live && !task.skip ? (task.paused ? '继续' : '暂停') : '蜘蛛拆解' }}
        </button>
        <button
          v-if="!task.skip"
          @click="step"
          :disabled="task.singleStep && !task.paused && !task.skip"
        >
          单步 ▸
        </button>
        <button v-if="live" @click="cancel">结束</button>
        <button v-else @click="inspect(current)">反查原表</button>
        <button @click="code">查看代码</button>
        <button class="more" @click="emit('explore', current)">字段检索 ↗</button>
      </div>
      <div class="note" aria-live="polite">
        <b>{{
          live
            ? task.skip
              ? staticSteps[stage]
              : (task.paused ? '已暂停 · ' : '') + (stage >= 7 ? '图形反查' : status)
            : trial
              ? '副本试算'
              : origin
        }}</b>
        <span>{{
          trial
            ? '仅替换图中选中月份，反查仍指向课件原值。'
            : live
              ? task.skip
                ? staticNotes[stage]
                : stage < 3
                  ? '按行号找到原文，脚尖着色后才读取。'
                  : stage === 3
                    ? '原值留在记录中，副本送到计算位置。'
                    : stage === 4
                      ? report.calc
                      : stage >= 7
                        ? '先找到选中的图形，再回到记录。'
                        : '把数据点放到对应的刻度。'
              : report.note
        }}</span>
      </div>
    </div>
    <dialog ref="dialog" @close="closeCode" aria-label="计算与绘图代码">
      <template v-if="codeOpen">
        <header>
          <h2>{{ p.title }} · 从字段到图形</h2>
          <button @click="dialog?.close()">关闭 ×</button>
        </header>
        <p>{{ sourceType(p) }} · {{ p.source }}　{{ p.unit }}</p>
        <p v-for="m of matrix" :key="m.index">
          #{{ m.r.line }}　{{
            columnKeys(p, m.index)
              .map((k, i) => k + ' = ' + (i ? m.r.values[i - 1] : m.r.key))
              .join('　')
          }}
        </p>
        <h3>计算</h3>
        <p>{{ report.calc }}　{{ report.conclusion }}</p>
        <pre>{{ lines[0] }}</pre>
        <h3>绘图</h3>
        <p>
          {{
            loan || p.id === 'traffic' ? '横向按记录顺序，纵向按原值映射，点选传回源行。' : report.note
          }}
        </p>
        <pre>{{ lines[1] }}</pre>
        <button @click="task.lamps = !task.lamps">{{ task.lamps ? '关闭' : '打开' }}机械指示灯</button>
      </template>
    </dialog>
  </section>
</template>
<style scoped src="./terminal.css"></style>
