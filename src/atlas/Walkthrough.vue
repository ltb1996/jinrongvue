<script setup lang="ts">
import { onMounted, shallowRef, computed } from 'vue'
import axios from 'axios'
import Model from './space/Model.vue'
const volume = shallowRef(false)
import { sample, type Panel } from './finance/data'
import Plot from './finance/Plot.vue'
const emit = defineEmits<{ close: [] }>()
const modal = shallowRef<HTMLDialogElement>()
const current = shallowRef(0),
  stage = shallowRef(0)
const steps = ['Mock.js', 'Axios', 'JavaScript', 'Vue 3', 'ECharts']
const text = [
  '从课件的 installationPlan 模拟接口读取六个月的贷款余额与新增放款。切换月份，可以沿着同一笔记录看后续步骤。',
  '通过 Axios 的本地适配器取得数据。此处只演示 GET 请求和响应的结构，没有访问银行。',
  '取同一月份的两个字段。新增放款除以贷款余额，换算为百分比并四舍五入到整数。',
  '月份的索引保存在响应式状态中。改选月份时，当前值与下方标记一起更新。',
  '两组柱形读取左轴，折线读取右轴。点选图中数据或切换月份，核对当前值。',
]
type Plan = { category: string[]; barData: number[]; lineData: number[]; rateData: string[] }
const samplePlan = sample<Plan>('installationPlan')
const plan = shallowRef(samplePlan),
  response = shallowRef('加载中')
const points = computed(() =>
  plan.value.category.map((key, i) => {
    const balance = plan.value.barData[i],
      fresh = plan.value.lineData[i]
    return { key, line: i + 1, values: [balance, fresh, Number(((fresh / balance) * 100).toFixed(0))] }
  }),
)
const panel = computed<Panel>(() => ({
  id: 'loans',
  title: '放款情况统计',
  dimension: '月份',
  columns: ['贷款余额', '新增放款', '新增占比 (%)'],
  unit: '金额单位待核',
  source: 'installationPlan',
  detail: '',
  points: points.value,
}))
const cylinders = computed(() => ({
  kind: 6,
  topic: current.value,
  active: current.value,
  selected: current.value,
  broken: false,
  pulse: stage.value,
  values: points.value.flatMap((p) => p.values.slice(0, 2)),
  tags: points.value.map((p) => p.key.slice(-2) + '月'),
  limit: Math.max(...plan.value.barData),
}))
const row = computed(() => points.value[current.value])
function go(i: number) {
  volume.value = false
  stage.value = i
}
onMounted(async () => {
  modal.value?.showModal()
  try {
    const result = await axios.get<Plan>('/bigscreen/installationPlan', {
      adapter: async (config) => ({
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: samplePlan,
      }),
    })
    plan.value = result.data
    response.value = 'GET ' + result.config.url + '　' + result.status + ' OK'
  } catch {
    response.value = '本地请求未完成，保留原模拟样本'
  }
})
</script>
<template>
  <dialog ref="modal" aria-labelledby="demo" @close="emit('close')">
    <header class="row">
      <h2 id="demo">一条记录怎样变成图？</h2>
      <button class="rim" @click="modal?.close()">关闭 ×</button>
    </header>
    <nav aria-label="数据示例步骤">
      <button
        v-for="(s, i) in steps"
        :key="s"
        :aria-current="i === stage ? 'step' : undefined"
        @click="go(i)"
      >
        {{ s }}
      </button>
    </nav>
    <p class="sub">独立教学演示 · 使用成果页同一组模拟放款样本，金额单位待核。</p>
    <div class="grid">
      <section>
        <label
          >观察月份　<select v-model="current">
            <option v-for="(p, i) in points" :key="p.key" :value="i">{{ p.key }}</option>
          </select></label
        >
        <h3>{{ steps[stage] }}</h3>
        <p>
          {{
            volume ? '外筒高度代表余额，金柱代表新增。点选月份，合拢后看金柱占外筒的比例。' : text[stage]
          }}
        </p>
        <button class="link volume" @click="volume = !volume">
          {{ volume ? '返回五步追踪' : '立体对照 ↗' }}
        </button>
        <div class="row">
          <button class="rim" :disabled="stage === 0" @click="go(stage - 1)">上一步</button
          ><button class="cta" @click="go((stage + 1) % 5)">
            {{ stage === 4 ? '从头回看' : '下一步' }}
          </button>
        </div>
      </section>
      <section class="display">
        <Model v-if="volume" :data="cylinders" :intro="true" @pick="current = $event" />
        <Plot v-else-if="stage === 4" :panel="panel" :selected="current" @select="current = $event" />
        <div v-else-if="stage === 3" class="selector">
          <button v-for="(p, i) in points" :key="i" :aria-pressed="current === i" @click="current = i">
            {{ p.key }} <b>{{ p.values[2] }}%</b>
          </button>
        </div>
        <div class="snapshot" v-else :key="stage">
          <template v-if="stage < 2"
            ><code>{{ stage === 0 ? 'installationPlan' : response }}</code>
            <div
              class="arrays"
              v-for="(list, name) in {
                category: plan.category,
                barData: plan.barData,
                lineData: plan.lineData,
              }"
              :key="name"
            >
              <code>{{ name }}</code>
              <div>
                <button
                  v-for="(item, i) in list"
                  :key="i"
                  @click="current = i"
                  :aria-pressed="current === i"
                >
                  {{ name === 'category' ? String(item).slice(5) + ' 月' : item }}
                </button>
              </div>
            </div></template
          >
          <template v-else
            ><code>Math.round(新增放款 / 贷款余额 * 100)</code>
            <div class="formula" :key="current">
              <span>{{ row.values[1] }} ÷ {{ row.values[0] }} × 100</span><b>{{ row.values[2] }}%</b>
            </div></template
          >
        </div>
        <div aria-live="polite" class="readout">
          {{ row.key }}　余额 {{ row.values[0] }}　新增 {{ row.values[1] }}
          <strong v-if="stage > 1 || volume">　占比 {{ row.values[2] }}%</strong>
        </div>
      </section>
    </div>
  </dialog>
</template>
<style scoped>
dialog {
  max-width: min(95vw, 1100px);
  width: 100%;
}
header {
  justify-content: space-between;
}
nav {
  margin: 24px 0 12px;
  display: flex;
  border-bottom: 1px solid var(--line);
}
nav button {
  padding: 12px 2px;
  flex: 1;
}
nav button[aria-current] {
  color: var(--blue);
  box-shadow: inset 0 -3px var(--blue);
  font-weight: 700;
}
.grid {
  display: grid;
  grid-template-columns: 1fr 1.6fr;
  gap: 32px;
  margin-top: 22px;
}
select {
  background:var(--panel);
  padding: 6px 12px;
  border: 1px solid var(--line);
}
h3 {
  font-size: 30px;
  margin: 20px 0 10px;
}
section p {
  line-height: 1.9;
  margin-bottom: 24px;
}
.display {
  background: #0c171f;
  padding: 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}
.snapshot,
.formula,
.selector {
  animation: pull 0.47s cubic-bezier(0.2, 0.82, 0.17, 1);
}
@keyframes pull {
  from {
    opacity: 0.6;
    transform: translateX(-12px);
    clip-path: inset(0 75% 0 0);
  }
  to {
    clip-path: inset(0);
  }
}
.arrays {
  margin-top: 12px;
}
.arrays div,
.selector {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
}
.selector {
  grid-template-columns: repeat(3, 1fr);
}
.selector button {
  padding: 18px 0;
}
b {
  display: block;
  font-size: 24px;
}
.display button {
  min-height: 42px;
  background:var(--panel);
  border: 1px solid var(--line);
  font-weight: 600;
}
.display button[aria-pressed='true'] {
  background: var(--blue);
  color:#0b2029;
  border-color: transparent;
}
.formula {
  padding: 35px 0;
  text-align: center;
  font-size: 27px;
}
.formula b {
  font-size: 60px;
  color: var(--blue);
}
code {
  overflow-wrap: anywhere;
  font-size: 14px;
}
.readout {
  margin-top: 16px;
  background: #233846;
  padding: 12px;
}
@media (max-width: 800px) {
  dialog {
    padding: 16px;
  }
  .grid {
    display: block;
  }
  .display {
    margin-top: 16px;
    padding: 12px;
    font-size: 13px;
  }
  nav {
    font-size: 12px;
    gap: 5px;
  }
  h2 {
    font-size: 18px;
  }
  h3 {
    font-size: 22px;
    margin: 12px 0;
  }
  section p {
    font-size: 14px;
    margin-bottom: 12px;
  }
  code {
    font-size: 12px;
  }
  .arrays {
    margin-top: 5px;
  }
}
.specimen {
  min-height: clamp(250px, 41svh, 420px);
  flex: 1;
}
section p {
  margin-bottom: 8px;
}
.volume {
  margin: 0 0 14px;
}
@media (max-width: 800px) {
  dialog {
    padding: 14px;
    max-height: 96svh;
  }
  nav {
    margin: 8px 0;
    font-size: 13px;
  }
  nav button {
    padding-block: 6px;
  }
  section p {
    line-height: 1.55;
  }
  h3 {
    display: none;
  }
  select {
    margin-bottom: 6px;
  }
  .grid {
    margin-top: 10px;
  }
  .volume {
    float: right;
    min-height: 42px;
    margin: 0;
  }
  .display {
    padding: 6px;
    margin-top: 8px;
    --plot: 225px;
  }
  .readout {
    padding: 6px;
    margin-top: 6px;
    font-size: 14px;
  }
  .display .specimen {
    min-height: clamp(184px, calc(100svh - 526px), 310px);
  }
}
</style>
