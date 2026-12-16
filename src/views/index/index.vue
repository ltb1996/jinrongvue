<script setup lang="ts">
import { computed, watch, reactive, shallowRef, defineAsyncComponent } from 'vue'
import { samples, apply, type Panel } from '../../atlas/finance/data'
import type { Snapshot } from '../../atlas/finance/schema'
import Plot from '../../atlas/finance/Plot.vue'
import CashLedger from '../../atlas/finance/CashLedger.vue'
import Preferences from '../../atlas/finance/Preferences.vue'
import Inspect from '../../atlas/finance/Inspect.vue'
import { useSettingStore } from '@/stores/setting/setting'
const ImportSheet = defineAsyncComponent(() => import('../../atlas/finance/ImportSheet.vue'))
const base = samples(),
  snapshot = shallowRef<Snapshot | null>(null)
const panels = computed(() => apply(base, snapshot.value))
const inspect = shallowRef<Panel>(),
  showImport = shallowRef(false)
const positions = reactive<Record<string, number>>({ balances: 0, cash: 0 })
watch(
  snapshot,
  () => {
    positions.balances = positions.cash = 0
  },
  { flush: 'sync' },
)
const selected = shallowRef(0)
function view(p: Panel, i = positions[p.id] ?? 0) {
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
  <section class="board" :class="{ compact: prefs.isScale }">
    <header class="row">
      <div>
        <h1>金融数据总览</h1>
        <p class="sub" role="status">
          {{
            snapshot
              ? snapshot.file +
                ' · 首表 ' +
                snapshot.rows.length +
                ' 行已应用于流量和两张现金表，另五项为模拟。'
              : '课堂模拟数据 · 八项指标，未连接实时银行服务'
          }}
        </p>
      </div>
      <button v-if="snapshot" class="link" @click="snapshot = null">恢复模拟数据</button>
      <Preferences /><button class="cta" @click="showImport = true">导入 Excel ↑</button>
    </header>
    <div class="grid">
      <article v-for="p in panels" :key="p.id" :class="p.id" :data-panel="p.id">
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
        <Plot v-else :panel="p" @select="view(p, $event)" />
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
    />
    <ImportSheet v-if="showImport" @apply="activate" @close="showImport = false" />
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
</style>
