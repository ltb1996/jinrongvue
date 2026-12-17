<script setup lang="ts">
import { onBeforeUnmount, computed, watch, reactive, shallowRef, defineAsyncComponent } from 'vue'
import type { Panel } from '../../atlas/finance/data'
import { useFinanceSession } from '../../atlas/finance/session'
import { storeToRefs } from 'pinia'
import type { Snapshot } from '../../atlas/finance/schema'
import Plot from '../../atlas/finance/Plot.vue'
import CashLedger from '../../atlas/finance/CashLedger.vue'
import Preferences from '../../atlas/finance/Preferences.vue'
import Inspect from '../../atlas/finance/Inspect.vue'
import Terminal from '../../atlas/finance/Terminal.vue'
import { useRoute } from 'vue-router'
import { initialPair } from '../../atlas/finance/analysis'
import { useSettingStore } from '@/stores/setting/setting'
const Spider = defineAsyncComponent(() => import('../../atlas/spider/Spider.vue'))
const route = useRoute()
const exploring = shallowRef(route.query.mode !== 'audit'),
  job = shallowRef({ panel: 3, row: 5 }),
  focus = shallowRef<number>()
const ImportSheet = defineAsyncComponent(() => import('../../atlas/finance/ImportSheet.vue'))
const { snapshot, panels } = storeToRefs(useFinanceSession())
const base = panels.value
const detailed = shallowRef(route.query.mode === 'fields' || route.query.read === '1')
const overview = computed(() => exploring.value && !detailed.value)
const selectedPanel = base.findIndex((p) => p.id === route.query.panel)
if (selectedPanel >= 0) {
  const n = Number(route.query.row)
  job.value = {
    panel: selectedPanel,
    row: Number.isInteger(n) && base[selectedPanel].points[n] ? n : initialPair(base[selectedPanel])[1],
  }
}
const terminalRow = shallowRef<number>()
const inspect = shallowRef<Panel>(),
  showImport = shallowRef(false)
const positions = reactive<Record<string, number>>({ balances: 0, cash: 0 })
watch(
  snapshot,
  () => {
    positions.balances = positions.cash = 0
    focus.value = undefined
    terminalRow.value = undefined
    job.value = { panel: 0, row: 0 }
  },
  { flush: 'sync' },
)
const labels = ['流量', '客户', '交易', '放款', '科技', '产品', '余额', '经营']
const narrow = matchMedia('(max-width:1090px)')
const single = shallowRef(narrow.matches)
function adapt() {
  single.value = narrow.matches
}
narrow.addEventListener('change', adapt)
onBeforeUnmount(() => narrow.removeEventListener('change', adapt))
const tab = shallowRef(Math.max(0, selectedPanel))
watch(
  () => route.query.mode,
  (mode) => {
    exploring.value = mode !== 'audit'
    detailed.value = mode === 'fields'
  },
)
function openTask(i: number, j = positions[panels.value[i].id] ?? 0) {
  detailed.value = true
  job.value = { panel: i, row: j }
  exploring.value = true
}
function analyze(i: number, j: number) {
  exploring.value = false
  tab.value = i
  focus.value = j
  const id = panels.value[i].id
  if (id === 'cash' || id === 'balances') positions[id] = j
}
function toggle() {
  if (exploring.value) analyze(job.value.panel, job.value.row)
  else openTask(tab.value, positions[panels.value[tab.value].id] ?? focus.value ?? 0)
}
function overviewAt(i: number, row?: number) {
  detailed.value = false
  exploring.value = true
  terminalRow.value = row
  job.value = { panel: i, row: row ?? initialPair(panels.value[i])[1] }
}
function choose(i: number) {
  if (overview.value) overviewAt(i)
  else if (exploring.value) openTask(i)
  else {
    tab.value = i
    focus.value = undefined
  }
}
function trace(p: Panel, i: number) {
  inspect.value = undefined
  openTask(panels.value.indexOf(p), i)
}
const group = (i: number) => (single.value ? i : Math.floor(i / 3))
const page = computed(() => panels.value.filter((p, i) => group(i) === group(tab.value)))
const selected = shallowRef(0)
function view(p: Panel, i = positions[p.id] ?? (panels.value[tab.value] === p ? focus.value : 0) ?? 0) {
  selected.value = i
  inspect.value = p
}
const prefs = useSettingStore()
function activate(s: Snapshot) {
  snapshot.value = s
  showImport.value = false
}
</script>
<template>
  <section class="board" :class="{ compact: prefs.isScale, exploring, overview }">
    <header class="row">
      <div>
        <h1 v-if="!overview">金融数据总览</h1>
        <strong v-else>金融数据分析</strong>
        <p class="sub" role="status">
          {{
            snapshot
              ? snapshot.file +
                ' · 首表 ' +
                snapshot.rows.length +
                ' 行已应用于流量和两张现金表，另五项为模拟。'
              : '课堂模拟数据 · 非实时'
          }}
        </p>
      </div>
      <RouterLink class="link" to="/screen">综合大屏</RouterLink>
      <button v-if="snapshot" class="link" @click="snapshot = null">恢复模拟数据</button>
      <button
        v-if="!overview"
        class="link"
        @click="overviewAt(exploring ? job.panel : tab, exploring ? job.row : focus)"
      >
        分析总览
      </button>
      <button class="link switch" @click="toggle">{{ exploring ? '关闭蜘蛛' : '蜘蛛追踪' }}</button
      ><Preferences /><button class="cta" @click="showImport = true">导入 Excel ↑</button>
    </header>
    <nav aria-label="八项指标">
      <button
        v-for="(p, i) in panels"
        :key="p.id"
        :aria-pressed="exploring ? job.panel === i : group(i) === group(tab)"
        :data-open="p.id"
        @click="choose(i)"
      >
        <span v-if="overview" aria-hidden="true">0{{ i + 1 }}</span
        >{{ labels[i] }}
        <svg
          v-if="overview"
          viewBox="0 0 28 26"
          fill="none"
          aria-hidden="true"
          stroke="currentColor"
          stroke-width="1.6"
        >
          <path
            :d="
              [
                'M1 19L9 7l7 9L27 3M1 11l7 7 9-6 9 10',
                'M1 6h13M1 11h25M1 16h7M1 21h16',
                'M13 2A11 11 0 1 0 24 14H13ZM17 2V10H25A10 10 0 0 0 17 2',
                'M4 23V10M11 23V5M18 23V9M25 23V2M1 16l9-4 8 5 9-7',
                'M14 2L25 9V19L14 24L3 19V9ZM14 6L20 12 14 19 6 14Z',
                'M2 5h24M2 10h17M2 15h13M2 20h8',
                'M14 1v24M2 6h12M14 12h10M4 18h10',
                'M1 5h26M1 13h26M1 21h26M8 5v16M19 5v16',
              ][i]
            "
          />
        </svg>
      </button>
    </nav>
    <Terminal
      v-if="overview"
      :key="panels[job.panel].id + (snapshot ? 'sheet' : 'base')"
      :panel="panels[job.panel]"
      :row="terminalRow"
      :sleeping="showImport || !!inspect"
      @explore="openTask(job.panel, $event)"
      @sync="job.row = $event"
      @inspect="view"
    />
    <Spider
      v-else-if="exploring"
      :panels="panels"
      :start="job.panel"
      :row="job.row"
      :sleeping="showImport || !!inspect"
      @sync="(panel, row) => (job = { panel, row })"
      @inspect="view"
      @analyse="analyze"
    />
    <div v-else class="grid" :class="{ single }">
      <article v-for="p in page" :key="p.id" :class="p.id" :data-panel="p.id">
        <div class="heading">
          <h2>{{ p.title }}</h2>
          <button :aria-label="'核对' + p.title" @click="view(p)">核对 ↗</button>
        </div>
        <div class="caption">
          <span :class="{ imported: p.excel }"
            >{{ p.excel ? '首表' : '模拟' }} · {{ p.points.length }} {{ p.excel ? '行' : '条' }}</span
          >{{ p.unit }}
        </div>
        <CashLedger
          v-model="positions[p.id]"
          v-if="p.id === 'balances' || p.id === 'cash'"
          :panel="p"
          :cycle="
            p.id === 'cash' ? prefs.indexConfig.rightBottomSwiper : prefs.indexConfig.leftBottomSwiper
          "
        />
        <div v-else-if="p.id === 'clients'" class="clientsList">
          <button v-for="(item, i) in p.points" :key="item.key" @click="view(p, i)">
            {{ item.key }}<b>{{ item.values[0].toLocaleString('en-US') }}</b>
            <div>
              <i
                :style="{
                  width: (100 * item.values[0]) / Math.max(...p.points.map((x) => x.values[0])) + '%',
                }"
              />
            </div>
          </button>
        </div>
        <Plot
          terminal
          v-else
          :panel="p"
          :selected="panels[tab] === p ? focus : undefined"
          @select="view(p, $event)"
        />
        <div v-if="p.id === 'traffic'" class="peaks">
          <span v-for="(c, i) in p.columns" :key="c"
            >{{ c }} 峰值　<b>{{ Math.max(...p.points.map((pt) => pt.values[i])) }}</b></span
          >
        </div>
      </article>
    </div>
    <Inspect
      :position="selected"
      v-if="inspect"
      :panel="inspect"
      :snapshot="snapshot"
      @close="inspect = undefined"
      @trace="trace"
    />
    <ImportSheet
      v-if="showImport"
      :exploring="exploring"
      @apply="activate"
      @close="showImport = false"
    />
  </section>
</template>
<style scoped>
.board {
  padding: 32px clamp(18px, 3.2vw, 64px) 50px;
  margin: auto;
  max-width: 1950px;
  --pad: clamp(16px, 1.6vw, 32px);
  --gap: 16px;
}
header {
  margin-bottom: 26px;
  overflow-wrap: anywhere;
}
header > div {
  margin-right: auto;
}
h1 {
  font-size: clamp(27px, 2.4vw, 50px);
  margin-bottom: 7px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--gap);
}
article {
  grid-column: span 4;
  background: #fff;
  padding: var(--pad);
  box-shadow: 0 3px 14px #12265a05;
  min-width: 0;
  border-radius: 8px;
}
.traffic {
  grid-column: span 6;
  background: #0e2351;
  color: white;
  --plot: 228px;
}
.clients,
.trades {
  grid-column: span 3;
}
.balances,
.cash {
  grid-column: span 6;
}
.heading,
.caption,
.peaks {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}
.heading h2 {
  font-size: clamp(16px, 1.24vw, 25px);
  letter-spacing: -0.025em;
}
.heading button {
  font-size: 14px;
  white-space: nowrap;
  min-height: 36px;
  color: var(--blue);
}
.heading button:hover {
  text-decoration: underline;
}
.caption {
  font-size: 13px;
  margin: 1px 0 18px;
  color: var(--quiet);
  flex-wrap: wrap;
}
.traffic button,
.traffic .caption {
  color: #becff6;
}
.peaks {
  justify-content: center;
  gap: 2vw;
  color: #d6e1f8;
  font-size: 13px;
  margin-top: 8px;
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}
.peaks b {
  color: var(--mint);
  font-size: 17px;
}
.peaks span + span b {
  color: #ffa570;
}
.clientsList {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px 15%;
  align-content: space-evenly;
  height: var(--plot, 240px);
  font-size: 15px;
  color: var(--quiet);
}
.clientsList b {
  display: block;
  font-size: clamp(24px, 2.2vw, 43px);
  font-weight: 600;
  letter-spacing: -0.04em;
  color: var(--ink);
  margin: 4px 0;
}
.clientsList button {
  text-align: left;
}
.clientsList button:hover b {
  color: var(--blue);
}
.clientsList > button > div {
  background: #e7ecfa;
  height: 4px;
}
i {
  display: block;
  background: var(--blue);
  height: 100%;
  animation: grow 0.7s cubic-bezier(0.22, 0.75, 0.23, 1);
  transform-origin: left;
}
@keyframes grow {
  from {
    transform: scaleX(0);
  }
}
.imported {
  font-weight: bold;
  color: #007460;
}
.traffic .imported {
  color: var(--mint);
}
.compact {
  --pad: 14px;
  --gap: 9px;
  padding: 15px 2%;
}
.compact header {
  margin-bottom: 14px;
}
.compact .caption {
  margin-bottom: 6px;
}
.compact article {
  --plot: 210px;
}
@media (max-width: 1200px) {
  .grid article {
    grid-column: span 6;
  }
  .grid .traffic,
  .grid .products {
    grid-column: span 12;
  }
  .grid .products {
    --plot: 260px;
  }
}
@media (max-width: 800px) {
  .grid {
    display: block;
  }
  .board {
    padding: 22px 12px;
  }
  .grid article {
    margin-bottom: 14px;
  }
  .heading h2 {
    font-size: 17px;
  }
  .caption {
    margin-bottom: 10px;
  }
  header > div {
    width: 100%;
  }
  .clientsList {
    height: 190px;
  }
  .peaks {
    justify-content: space-between;
  }
  .grid .trades {
    --plot: 260px;
  }
}
.board {
  padding-block: clamp(12px, 3svh, 46px);
}
nav {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
  margin-bottom: 2vh;
}
nav button {
  padding: 10px 0;
  background: #e3e8f5;
  border-radius: 6px;
}
nav [aria-pressed='true'] {
  background: #203aba;
  color: white;
}
nav button:nth-child(3),
nav button:nth-child(6) {
  margin-right: 12px;
}
.grid:not(.single) article {
  --plot: clamp(220px, calc(100svh - 474px), 470px);
}
.grid:not(.single) .clients,
.grid:not(.single) .trades {
  grid-column: span 3;
}
.grid:not(.single) .traffic {
  grid-column: span 6;
}
.grid:not(.single) :is(.loans, .radar, .products) {
  grid-column: span 4;
}
.grid.single {
  display: block;
}
.grid.single article {
  --plot: clamp(194px, calc(100svh - 540px), 460px);
}
.grid article {
  border-radius: 15px;
  box-shadow: 0 16px 60px #1420490b;
}
.compact .grid article {
  --plot: clamp(180px, calc(100svh - 540px), 350px);
}
@media (max-width: 800px) {
  nav {
    grid-template-columns: repeat(4, 1fr);
  }
  nav button {
    padding: 6px 0;
  }
  nav button:nth-child(3),
  nav button:nth-child(6) {
    margin-right: 0;
  }
  header {
    margin-bottom: 12px;
  }
  .board h1 {
    font-size: 24px;
  }
  .grid article {
    margin: 0;
  }
  .peaks {
    gap: 0;
  }
}
@media (max-height: 720px) {
  .grid.single article {
    --plot: 180px;
  }
  .board {
    padding-block: 10px;
  }
}
.exploring {
  background: #09121b;
  color: #ecf5f4;
  min-height: calc(100svh - clamp(57px, 8.2svh, 78px));
}
.exploring header .sub,
.exploring header > .link {
  color: #a7bfc6;
}
.exploring nav button {
  background: #152634;
  color: #c3d8df;
  border-radius: 3px;
}
.exploring nav button[aria-pressed='true'],
.exploring header > .cta {
  background: #aceada;
  color: #13252a;
}
.exploring header {
  margin-bottom: 1.6vh;
}
.exploring header :deep(dialog) {
  color: var(--ink);
}
@media (max-width: 800px) {
  .exploring header {
    gap: 7px;
  }
  .exploring header .cta {
    min-height: 31px;
    padding: 4px 9px;
  }
  .exploring header button {
    font-size: 12px;
  }
  .exploring header .sub {
    font-size: 11px;
  }
  .exploring nav {
    margin-bottom: 6px;
  }
  .exploring h1 {
    font-size: 20px;
    margin: 0;
  }
  .exploring {
    padding: 7px 9px;
  }
}
@media (max-width: 800px) {
  .exploring header > .rim {
    min-height: 32px;
    padding: 5px 9px;
  }
  .exploring header {
    margin-bottom: 6px;
  }
  .exploring nav {
    gap: 3px;
  }
  .exploring nav button {
    padding: 3px 0;
    font-size: 13px;
  }
  .exploring {
    min-height: calc(100svh - 78px);
  }
}
@media (max-width: 740px) and (max-height: 790px) {
  .exploring {
    min-height: calc(100svh - 46px);
  }
}
</style>
<style src="../../atlas/finance/console.css"></style>
