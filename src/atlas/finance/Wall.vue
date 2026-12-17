<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import Mast from '../Mast.vue'
import ShowTools from '../ShowTools.vue'
import { useShow, useSequence } from '../exhibition'
import ItemWrap from '@/components/item-wrap'
import BorderBox13 from '@/components/datav/border-box-13'
import { useSettingStore } from '@/stores/setting/setting'
import { useFinanceSession } from './session'
import type { Panel } from './data'
import Plot from './Plot.vue'
import Preferences from './Preferences.vue'
import WallRows from './WallRows.vue'
import Inspect from './Inspect.vue'
const ImportSheet = defineAsyncComponent(() => import('./ImportSheet.vue'))
const { home, running } = useShow()
const cursor = shallowRef(0)
useSequence(4200, () => (cursor.value = (cursor.value + 1) % finance.panels[0].points.length))
const prefs = useSettingStore(),
  finance = useFinanceSession(),
  router = useRouter()
const now = shallowRef(dayjs()),
  upload = shallowRef(false),
  inspect = shallowRef<Panel>(),
  selected = shallowRef(0)
const timer = setInterval(() => (now.value = dayjs()), 1000)
onBeforeUnmount(() => clearInterval(timer))
const titles = {
  clients: '中国银行客户统计',
  trades: '中国银行交易金额分布',
  balances: '数据统计图 · 现金余额',
  traffic: '实时流量检测',
  loans: '放款情况统计',
  radar: '金融科技发展能力雷达图',
  products: '产品户均贷款余额',
  cash: '数据统计图 · 经营现金',
}
const groups = computed(() =>
  [
    [1, 2, 6],
    [0, 3],
    [4, 5, 7],
  ].map((col) => col.map((i) => finance.panels[i])),
)
const peaks = computed(() =>
  finance.panels[0].columns.map((name, i) => ({
    name,
    value: Math.max(...finance.panels[0].points.map((r) => r.values[i])),
  })),
)
function view(p: Panel, i = 0) {
  selected.value = i
  inspect.value = p
}
function activate(snapshot: import('./schema').Snapshot) {
  finance.snapshot = snapshot
  upload.value = false
}
function trace(p: Panel, i: number) {
  router.push({ path: '/index', query: { mode: 'fields', panel: p.id, row: i } })
}
</script>
<template>
  <Mast v-if="!home" class="wallNav" />
  <main class="wall" :class="{ tight: prefs.isScale }">
    <header class="crest">
      <div class="actions">
        <button class="upload" @click="upload = true">
          <img src="@/assets/img/upload.png" alt="" />上传文件
        </button>
        <button v-if="finance.snapshot" @click="finance.snapshot = null">恢复模拟数据</button>
        <RouterLink v-if="!home" to="/index?mode=audit">数据核验</RouterLink>
      </div>
      <h1>USY金融数据可视化平台</h1>
      <div class="clock">
        <time>周{{ '日一二三四五六'[now.day()] }}　{{ now.format('YYYY-MM-DD　HH:mm:ss') }}</time>
        <ShowTools v-if="home" />
        <template v-else>
          <Preferences />
          <RouterLink to="/screen?show=1">进入展示</RouterLink>
        </template>
      </div>
    </header>
    <div class="index-box">
      <div v-for="(col, c) in groups" :key="c" class="stack">
        <section v-for="p in col" :key="p.id" :data-wall="p.id">
          <template v-if="p.id === 'traffic'">
            <h2>
              <button @click="view(p)">{{ titles.traffic }}<small>（教学演示）</small></button>
            </h2>
            <p class="origin">
              {{
                finance.snapshot ? '首表流量和两张现金表 · 另五项模拟' : '课堂模拟数据 · 非实时'
              }}　·　单位及业务口径待核
            </p>
            <BorderBox13 class="flowbox">
              <div class="peak">
                <span v-for="pk in peaks" :key="pk.name"
                  >{{ pk.name }} 峰值
                  <b :title="String(pk.value)">{{
                    String(pk.value).length > 11 ? '≈' + pk.value.toExponential(3) : pk.value
                  }}</b></span
                >
              </div>
              <Plot wall :panel="p" :selected="running ? cursor : undefined" @select="view(p, $event)" />
            </BorderBox13>
          </template>
          <ItemWrap
            v-else
            :title="p.id === 'balances' && !p.excel ? '数据统计图 · 现金余额（重复样本）' : titles[p.id]"
          >
            <button
              class="inspectPanel"
              :aria-label="'核对' + titles[p.id]"
              title="查看原始记录"
              @click="view(p)"
            >
              ↗
            </button>
            <div v-if="p.id === 'clients'" class="rings">
              <button v-for="(r, i) in p.points" :key="r.key" @click="view(p, i)">
                <b>{{ r.values[0].toLocaleString('en-US') }}</b
                >{{ r.key }}{{ i === 3 ? '' : '客户' }}
              </button>
            </div>
            <div
              v-else-if="p.id === 'balances' || p.id === 'cash'"
              :class="{ ledger: p.id === 'balances' }"
            >
              <WallRows
                :panel="p"
                :cycle="
                  p.id === 'cash'
                    ? prefs.indexConfig.rightBottomSwiper
                    : prefs.indexConfig.leftBottomSwiper
                "
                :hold="upload || !!inspect || (!!home && !running)"
                @select="view(p, $event)"
              />
              <span v-if="p.id === 'balances'" class="discrepancy"
                >* 表示净增加额与期末减期初不符，点行核对</span
              >
            </div>
            <Plot v-else wall :panel="p" @select="view(p, $event)" />
          </ItemWrap>
        </section>
      </div>
    </div>
    <Inspect
      v-if="inspect"
      :panel="inspect"
      :snapshot="finance.snapshot"
      :position="selected"
      @close="inspect = undefined"
      @trace="trace"
    />
    <ImportSheet v-if="upload" :exploring="false" @apply="activate" @close="upload = false" />
  </main>
</template>
<style scoped>
.wallNav {
  color: #e3edf2;
  background: #090d11;
  border-color: #263441;
}
.wallNav :deep(nav .active::after) {
  height: 2px;
  background: #75def7;
}
@media (min-width: 881px) and (aspect-ratio > 6/5) {
  .wallNav {
    min-height: clamp(40px, 7svh, 74px);
  }
  .wallNav + .wall {
    height: calc(100dvh - clamp(40px, 7svh, 74px));
  }
}
.wall {
  --u: min(1vw, 1.82svh);
  --gap: 1.15svh;
  --plot: 100%;
  display: grid;
  grid-template-rows: 7.4% 1fr;
  height: 100dvh;
  background:
    linear-gradient(#0309103d, #03091166),
    url('@/assets/img/pageBg.png') center/cover #040913;
  color: #e4f4ff;
  padding: 1.2svh 0.84vw 1.05svh;
  font-size: max(11px, 0.83vw);
}
.wall.tight {
  --gap: 0.45svh;
  padding: 0.45svh 0.35vw;
}
.crest {
  background: url('@/assets/img/top.png') center top/100% 85% no-repeat;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  position: relative;
}
.crest::before,
.crest::after {
  content: '';
  position: absolute;
  top: 0;
  width: 7%;
  height: 5%;
  background: url('@/assets/img/headers/juxing1.png') center/100% 100%;
}
.crest::before {
  left: 11%;
}
.crest::after {
  right: 11%;
  transform: rotate(180deg);
}
h1 {
  font-size: calc(2.19 * var(--u));
  font-weight: 750;
  letter-spacing: 0.13em;
  margin-bottom: 0.45em;
  color: #b8f3ff;
  text-shadow: 0 0 18px #239ddd55;
}
.actions,
.clock {
  display: flex;
  align-items: center;
  gap: 1vw;
  padding-top: 0.4em;
}
.clock {
  justify-content: end;
}
.clock :deep(.rim:not(dialog *)),
.upload {
  display: inline-flex;
  align-items: center;
  gap: 0.5em;
  font-size: inherit;
  border: 1px solid #4081a3;
  background: #0c2c4c;
  border-radius: 3px;
  padding: 0.4em 0.76em;
  min-height: 0;
  color: #c7f5ff;
}
.upload img {
  height: 1em;
}
.crest a:hover,
.crest button:hover,
.inspectPanel:hover {
  color: #68edff;
}
.index-box {
  min-height: 0;
  display: grid;
  grid-template-columns: 540fr 700fr 540fr;
  gap: 2.8vw;
}
.stack {
  min-width: 0;
  display: grid;
  grid-template-rows: repeat(3, minmax(0, 1fr));
  gap: var(--gap);
  min-height: 0;
}
.stack:nth-child(2) {
  grid-template-rows: minmax(0, 2fr) minmax(0, 1fr);
}
section {
  position: relative;
  min-width: 0;
  min-height: 0;
}
.wall :deep(.dv-border-box-content) {
  padding: 0.7svh 0.92vw 1.4svh;
  display: grid;
  grid-template-rows: 4.3svh minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
}
.wall :deep(.dv-border-svg-container) {
  opacity: 0.62;
  filter: drop-shadow(0 0 4px #3777a745);
}
.wall :deep(.dv-border-svg-container path:first-child) {
  fill: #06111e95;
}
.wall :deep(.item_title) {
  height: 100%;
  line-height: 1;
}
.wall :deep(.title-inner) {
  font-size: calc(1.19 * var(--u));
  letter-spacing: 0.05em;
  -webkit-text-fill-color: #a2e7ff;
  background: none;
  font-weight: 620;
}
.wall :deep(.item_title > div) {
  opacity: 0.72;
  width: 2.15vw;
  height: 0.6vw;
  background-size: 100% 100%;
}
.wall :deep(.item_title_content) {
  height: 100%;
  min-height: 0;
}
.wall :deep(.item_title_content) > div:not(.rings, .plot) {
  height: 100%;
}
.ledger {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
}
.discrepancy {
  color: #ffcf90;
  font-size: max(8px, 0.74vw);
  text-align: center;
  padding-top: 0.3em;
}
[data-wall='balances'] :deep(.title-inner) {
  font-size: calc(1.05 * var(--u));
}
.inspectPanel {
  position: absolute;
  right: 1.35vw;
  top: 1.1svh;
  color: #90bcdd;
  font-size: 1.05em;
  line-height: 2;
  width: 1.9em;
}
[data-wall='traffic'] {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  text-align: center;
  grid-template-columns: minmax(0, 1fr);
}
h2 {
  font-size: calc(1.7 * var(--u));
  color: #aff6ff;
  letter-spacing: 0.16em;
}
h2 small {
  font-size: 0.62em;
  letter-spacing: 0.02em;
  color: #b6d6e8;
}
h2 button {
  letter-spacing: inherit;
}
h2::before,
h2::after {
  content: '';
  display: inline-block;
  width: 0.46em;
  height: 0.64em;
  border-inline: 0.15em solid #60dbff;
  transform: skew(-27deg);
  margin: 0 0.8em;
  opacity: 0.84;
}
h2::after {
  transform: skew(27deg);
}
.origin {
  color: #a9c6de;
  font-size: max(11px, 0.78vw);
  margin: 0.22em 0 0.48em;
}
.flowbox :deep(.dv-border-box-content) {
  grid-template-rows: auto minmax(0, 1fr);
  padding: 1.9svh 0.66vw 1.35svh;
}
.peak {
  display: flex;
  justify-content: space-evenly;
  gap: 0.3em;
  color: #c6d5e6;
  line-height: 1.3;
  margin-bottom: 0.4svh;
}
.peak b {
  font-size: 1.36em;
  color: #ffb262;
  margin-left: 0.25em;
}
.peak span + span b {
  color: #6eeaff;
}
.rings {
  height: 100%;
  display: flex;
  justify-content: space-around;
  align-items: center;
}
.rings button {
  width: 25%;
  font-size: 0.89vw;
  white-space: nowrap;
  color: #63f7ed;
}
.rings b {
  display: grid;
  place-items: center;
  width: min(90%, 10.4svh);
  aspect-ratio: 1;
  margin: 0 auto 2svh;
  font-size: calc(1.15 * var(--u));
  font-weight: 650;
  background: center / contain no-repeat url('@/assets/img/left_top_lan.png');
}
.rings :nth-child(2) {
  color: #72f7b6;
}
.rings :nth-child(2) b {
  background-image: url('@/assets/img/left_top_lv.png');
}
.rings :nth-child(3) {
  color: #ffd277;
}
.rings :nth-child(3) b {
  background-image: url('@/assets/img/left_top_huang.png');
}
.rings :nth-child(4) {
  color: #ff769d;
}
.rings :nth-child(4) b {
  background-image: url('@/assets/img/left_top_hong.png');
}
.rings button:hover b {
  filter: brightness(1.3);
}
@media (max-width: 1100px) {
  .index-box {
    gap: 1vw;
  }
  .wall {
    --u: 1.06vw;
  }
  .clock,
  .actions {
    gap: 0.65vw;
  }
}
@media (min-width: 881px) and (max-height: 540px) {
  .crest h1 {
    font-size: min(2.1vw, 4.7svh);
    margin: 0 0 0.1em;
  }
  .actions,
  .clock {
    padding: 0;
  }
  .crest .upload,
  .clock :deep(.rim:not(dialog *)) {
    padding: 0.2em 0.6em;
  }
  .wall :deep(.title-inner) {
    font-size: 1.07vw;
  }
  .wall :deep(.dv-border-box-content) {
    padding-block: 0.9svh 1.8svh;
  }
  .rings b {
    font-size: min(1vw, 2.17svh);
  }
  .flowbox :deep(.dv-border-box-content) {
    padding-top: 2.3svh;
  }
}
@media (max-width: 880px), (max-aspect-ratio: 6/5) {
  .wall {
    --u: 18px;
    height: auto;
    display: block;
    padding: 12px;
    background-size: auto 100vh;
    font-size: 14px;
  }
  h2 {
    font-size: clamp(18px, 5.25vw, 27px);
    white-space: nowrap;
  }
  h2::before,
  h2::after {
    margin-inline: 0.32em;
  }
  .crest::before,
  .crest::after {
    display: none;
  }
  .crest {
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: none;
    margin-bottom: 24px;
  }
  h1 {
    order: -1;
    font-size: clamp(19px, 5vw, 32px);
    margin: 0.7em 0 0;
  }
  .clock,
  .actions {
    gap: 12px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .index-box {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .stack,
  .stack:nth-child(2) {
    display: contents;
  }
  section {
    height: clamp(256px, 57vw, 345px);
  }
  [data-wall='traffic'] {
    height: 395px;
    order: -1;
  }
  .wall :deep(.dv-border-box-content) {
    grid-template-rows: 50px minmax(0, 1fr);
    padding: 4px 14px 16px;
  }
  .flowbox :deep(.dv-border-box-content) {
    grid-template-rows: auto minmax(0, 1fr);
    padding: 22px 10px 16px;
  }
  .wall :deep(.title-inner),
  [data-wall='balances'] :deep(.title-inner) {
    font-size: clamp(13px, 4vw, 18px);
  }
  .discrepancy {
    font-size: 11px;
  }
  .inspectPanel {
    top: 12px;
    right: 14px;
  }
  .rings button {
    font-size: clamp(11px, 3.1vw, 17px);
  }
  .rings b {
    font-size: clamp(12px, 3.25vw, 18px);
  }
  .peak {
    font-size: 12px;
    overflow-wrap: anywhere;
  }
}
</style>
