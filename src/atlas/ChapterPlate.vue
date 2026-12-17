<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { sample } from './finance/data'
import { days, week } from './space/ink'
const props = defineProps<{ page: number }>()
const k = ref(0),
  saved = ref<number>()
const loan = sample<{ category: string[]; barData: number[]; lineData: number[] }>('installationPlan')
const month = computed(
  () =>
    (loan.category.indexOf('2024-09') + (k.value % loan.category.length) + loan.category.length) %
    loan.category.length,
)
watch(
  () => props.page,
  () => {
    k.value = 0
    saved.value = undefined
  },
)
const tour = [
  ['项目介绍', '/projectindex'],
  ['核心技术', '/knowledge'],
  ['技术实操', '/basicoperate'],
  ['项目成果', '/index'],
]
const fields = [
  ['numone', '流量 · 序列 A'],
  ['leftnumone', '余额 · 期末余额'],
  ['gatewayno', '经营 · 与经营有关的现金'],
]
const layers = [
  ['工作簿首表', 'sheet.worker.ts · 表头必须包含十个指定字段。'],
  ['有效行', 'schema.ts · 保留源行号、原始单元格和解析值。'],
  ['应用快照', 'data.ts · apply 按字段位置映射成面板记录。'],
  ['Vue 视图', 'index.vue · 计算当前面板，更新图表或现金明细。'],
]
const paths = [
  ['样本', '本地响应函数', 'samples()', '八个面板'],
  ['导入', '本地工作簿', 'apply()', '流量和两张现金表'],
  ['图表', '面板记录', 'Plot.vue', 'ECharts · SVG'],
  ['明细', '两张现金表', 'CashLedger.vue', '可翻页的记录'],
]
</script>
<template>
  <figure class="plate">
    <template v-if="page === 0"
      ><div class="row">
        <button @click="k--" aria-label="上月">←</button>{{ loan.category[month]
        }}<button @click="k++" aria-label="下月">→</button>
      </div>
      <div class="bar" v-for="(name, i) in ['贷款余额', '新增放款']" :key="i">
        {{ name }}　{{ [loan.barData, loan.lineData][i][month]
        }}<i
          :style="{
            width:
              (100 * [loan.barData, loan.lineData][i][month]) /
                Math.max(...loan.barData, ...loan.lineData) +
              '%',
          }"
        /></div
    ></template>
    <template v-else-if="page === 1"
      ><div class="opts">
        <button v-for="([name], i) in tour" :aria-pressed="k === i" @click="k = i">{{ name }}</button>
      </div>
      <RouterLink class="link" :to="tour[k][1]">进入{{ tour[k][0] }} ↗</RouterLink></template
    >
    <template v-else-if="page === 2">
      <svg viewBox="0 0 320 158" role="img" aria-label="周五数值与纵轴上限的比例">
        <path
          d="M20 15V135H305M20 15H305M20 75H305"
          fill="none"
          stroke="#9ebabb"
          stroke-dasharray="3 4"
        />
        <g v-for="(n, i) in week" :key="i" :transform="'translate(' + (36 + i * 42) + ' 0)'">
          <path
            :d="'M0 135v-' + (120 * n) / (k ? 600 : 300)"
            stroke-width="22"
            :stroke="i === 4 ? '#cb5128' : '#629b9f'"
          />
          <text y="153" transform="translate(-12 0)">{{ days[i] }}</text>
        </g>
        <path
          :d="'M20 ' + (135 - (120 * 135) / (k ? 600 : 300)) + 'H306'"
          stroke="#b74422"
          stroke-dasharray="4 2"
        />
      </svg>
      <button @click="k = 1 - k">
        135 ÷ {{ k ? 600 : 300 }} = {{ k ? '22.5' : '45' }}%　换量程
      </button></template
    >
    <template v-else-if="page === 3"
      ><div>
        父组件　<b>{{ 15 + k }}</b>
      </div>
      <div class="opts">
        <span>A　{{ 15 + k }}</span
        ><span>B　{{ saved ?? 15 + k }}</span>
      </div>
      <div class="opts">
        <button @click="saved = saved === undefined ? 15 + k : undefined">
          {{ saved === undefined ? '断开' : '连接' }} B</button
        ><button @click="k++">写入 +1</button>
      </div></template
    >
    <template v-else-if="page === 4"
      ><button @click="k = 1 - k">{{ k ? '已应用首表 · 撤回' : '课堂模拟 · 试用首表' }}</button>
      <div class="opts">
        <span
          v-for="(name, i) in ['流量', '客户', '交易', '放款', '科技', '产品', '余额', '经营']"
          :class="{ lit: k && [0, 6, 7].includes(i) }"
          >{{ name }} · {{ k && [0, 6, 7].includes(i) ? '首表' : '模拟' }}</span
        >
      </div></template
    >
    <template v-else-if="page === 5"
      ><div class="opts">
        <button v-for="([name], i) in fields" :aria-pressed="k === i" @click="k = i">{{ name }}</button>
      </div>
      ↓ {{ fields[k][1] }}</template
    >
    <template v-else-if="page === 6"
      ><div class="opts">
        <button v-for="([name], i) in layers" :aria-pressed="k === i" @click="k = i">
          {{ i + 1 }}　{{ name }}
        </button>
      </div>
      <p>{{ layers[k][1] }}</p></template
    >
    <template v-else
      ><div class="opts">
        <button v-for="([name], i) in paths" :aria-pressed="k === i" @click="k = i">{{ name }}</button>
      </div>
      <div v-for="(v, i) in paths[k].slice(1)">{{ i ? '↓　' : '' }}{{ v }}</div></template
    >
  </figure>
</template>
<style scoped>
.plate {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
  align-items: center;
  min-width: 0;
  overflow-wrap: anywhere;
  max-width: 100%;
  padding: 24px;
  background: #0d141a;
  border-radius: 5px;
  color: #dff7fa;
}
.opts {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  text-align: center;
}
button,
.opts span {
  background:#20303a;
  padding: 9px 12px;
  border-radius: 3px;
  font-size: 14px;
}
button:hover,
button[aria-pressed='true'],
.opts .lit {
  background: #185b53;
  color: white;
}
.bar {
  width: 100%;
}
i {
  display: block;
  height: 16px;
  background: #338985;
  transition: width 0.42s;
  margin-top: 6px;
}
.bar:last-child i {
  background: #ce7446;
}
svg {
  fill: currentColor;
  width: 100%;
  font-size: 12px;
}
@media (max-width: 700px) {
  .plate {
    padding: 12px;
    gap: 8px;
    font-size: 14px;
  }
  button,
  .opts span {
    font-size: 13px;
    padding: 7px 4px;
  }
  svg {
    max-height: 125px;
  }
}
</style>
