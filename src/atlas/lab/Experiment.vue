<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useSequence, useShow } from '../exhibition'
import { sample } from '../finance/data'
import { labContent } from '../practice'
import { week } from '../space/ink'
import SourcePane from './SourcePane.vue'
import Runner from './execute.worker?worker'
const ChartDemo = defineAsyncComponent(() => import('./ChartDemo.vue'))
const { home } = useShow()
const props = defineProps<{ id: number; series?: number[] }>()
const lesson = labContent[props.id - 1].sections[0]
const labels = ['Vue 组件演示', 'QuickJS 同步执行', 'ECharts 实绘', 'Mock.js 随机生成', 'Axios 本地模拟']
const prompts = [
  '尝试修改初始消息，再输入一条新消息，观察标题与历史如何一起更新。',
  '编辑数组或运算后运行。支持同步 JavaScript，限时 0.9 秒，无网络和 DOM。',
  '按周一至周日输入七个数，比较各天的变化。',
  '调整年龄范围，运行两次，对照两份随机记录。',
  '输入一组数字 ID。选择响应状态，观察请求成功和失败时的差异。',
]
const defaults = ['Hello Vue!', lesson.code, '150, 230, 224, 218, 135, 147, 260', '18-60', '12345']
const input = shallowRef(
    props.id === 3 && props.series ? props.series.join(', ') : defaults[props.id - 1],
  ),
  message = shallowRef(''),
  draft = shallowRef(''),
  history = ref<string[]>([])
const failure = shallowRef(false),
  error = shallowRef(''),
  output = shallowRef(''),
  pending = shallowRef(false),
  visible = shallowRef(false)
const values = shallowRef<number[]>([])
const code = computed(() => {
  const t = input.value
  if (props.id === 1)
    return lesson.code
      .replace('< setup>', '<script setup>')
      .replaceAll("'Hello Vue!'", () => JSON.stringify(t))
  if (props.id === 3) return lesson.code.replace(defaults[2], () => t.replaceAll('，', ','))
  if (props.id === 4) return lesson.code.replace('18-60', () => t)
  if (props.id === 5)
    return lesson.code.replaceAll('12345', () => t).replace('ID: ' + t, 'ID: ' + JSON.stringify(t))
  return t
})
let worker: Worker | undefined,
  timer = 0,
  version = 0
function clear() {
  version++
  worker?.terminate()
  worker = undefined
  window.clearTimeout(timer)
  pending.value = false
  visible.value = false
  output.value = error.value = ''
}
const source = shallowRef<HTMLDialogElement>()
const archiveOpen = shallowRef(false)
function compare() {
  archiveOpen.value = true
  archive.value?.showModal()
}
const archive = shallowRef<HTMLDialogElement>()
watch([input, failure], clear, { flush: 'sync' })
onBeforeUnmount(clear)
function restore() {
  clear()
  input.value = defaults[props.id - 1]
  failure.value = false
}
function js() {
  const instance = (worker = new Runner())
  function done(reason: string, text = '') {
    if (instance !== worker) return
    clear()
    error.value = reason
    output.value = text
    visible.value = !!text
  }
  instance.onmessage = ({ data }) => done(data.error || '', data.output)
  instance.onerror = () => done('执行环境加载失败，请重试。')
  timer = window.setTimeout(() => done('执行超时，已终止。'), 6500)
  instance.postMessage(input.value)
}
function update(text: string) {
  if (text.trim()) {
    message.value = text
    history.value.push(text)
    draft.value = ''
  }
}
// Only predefined examples may be started by a timer.
const loans = computed(() =>
  sample<{ category: string[]; barData: number[]; lineData: number[] }>('installationPlan'),
)
useSequence(
  7100,
  (n) => {
    if (props.id === 3) {
      input.value = [defaults[2], '150, 230, 224, 218, 255, 147, 260'][n % 2]
    } else if (props.id === 2) {
      const row = [4, 5, 2][n % 3]
      const { category, barData, lineData } = loans.value
      const month = category[row],
        added = lineData[row],
        balance = barData[row]
      input.value = [
        '// ' + month + '放款样本 · 课件原值',
        'const added = ' + added,
        'const balance = ' + balance,
        '',
        'const rate = added / balance * 100',
        "console.log('新增占比', rate.toFixed(2) + '%')",
        "console.log('课件取整', Math.round(rate) + '%')",
      ].join('\n')
    } else return
    void run()
  },
  450,
)
async function run() {
  clear()
  const current = version
  pending.value = true
  const t = input.value.trim()
  try {
    if (!t) throw Error('请先填写实验输入。')
    if (props.id === 2) {
      js()
      return
    }
    if (props.id === 1) {
      message.value = input.value
      draft.value = ''
      history.value = []
    }
    if (props.id === 3) {
      const list = t.split(/[,，]/).map((v) => v.trim())
      if (
        list.length !== 7 ||
        list.some((v) => !v || !Number.isFinite(Number(v)) || Math.abs(Number(v)) > 1e9)
      )
        throw Error('需要七个逗号分隔的数字，每项绝对值不超过十亿。')
      values.value = list.map(Number)
    }
    if (props.id === 4) {
      const [low, high] = t.split('-').map(Number)
      if (!/^\d{1,3}-\d{1,3}$/.test(t) || low > high || high > 120)
        throw Error('请用 18-60 这样的范围，年龄为 0 到 120，最小值在前。')
      const { default: Mock } = await import('mockjs')
      if (current !== version) return
      const result = Mock.mock({
        list: [
          {
            'id|+1': 1,
            name: '@cname',
            ['age|' + low + '-' + high]: 1,
            city: '@city',
            email: '@email',
            registerDate: '@date("yyyy-MM-dd")',
            'status|1': ['活跃', '离线', '忙碌'],
            'points|0-1000': 0,
            'tags|1-3': ['@cword(2,4)'],
            address: '@province @city @county',
          },
        ],
      })
      output.value = JSON.stringify(result.list, null, 2)
    }
    if (props.id === 5) {
      if (!/^\d{1,12}$/.test(t)) throw Error('ID 需要 1 到 12 位数字。')
      const { default: axios } = await import('axios')
      if (current !== version) return
      const client = axios.create({
        adapter: async (config) => {
          if (failure.value) throw Error('模拟 404 · 找不到该用户，已进入 catch 分支。')
          return {
            config,
            status: 200,
            statusText: 'OK',
            headers: {},
            data: { ID: t, method: config.method, path: axios.getUri(config) },
          }
        },
      })
      const response = await client.get('/user', { params: { ID: t } })
      if (current !== version) return
      output.value = JSON.stringify({ status: response.status, data: response.data }, null, 2)
    }
    if (current === version) visible.value = true
  } catch (e) {
    if (current === version) error.value = e instanceof Error ? e.message : '运行失败'
  } finally {
    if (current === version && (props.id !== 2 || !worker)) pending.value = false
  }
}
</script>
<template>
  <div class="row title">
    <h2>{{ home && id === 2 ? 'JavaScript 实验 · 计算新增放款占比' : lesson.title }}</h2>
    <button v-if="id !== 2" class="link source" @click="source?.showModal()">查看代码 ↗</button
    ><button v-if="id === 3" class="link" @click="compare">对照初始图 ↗</button>
  </div>
  <p class="prompt">
    {{
      home && id === 2
        ? '修改新增放款或贷款余额后运行，比较两位小数与整数百分比。闲置 90 秒后恢复示例。'
        : prompts[id - 1]
    }}
  </p>
  <div class="workspace" :class="{ js: id === 2 }">
    <SourcePane class="script" :code="code" :editable="id === 2" @change="input = $event" @run="run" />
    <section class="result">
      <h3>{{ labels[id - 1] }}</h3>
      <p v-if="id !== 2" class="sub">
        {{ id === 5 ? 'params 写法 · 只走本地适配器' : '更改参数后重新运行示例。' }}
      </p>
      <label v-if="id !== 2"
        >{{ ['初始消息', '', '七天的数值', '年龄范围', '用户 ID'][id - 1]
        }}<input type="text" v-model="input" maxlength="140" @keydown.enter="run"
      /></label>
      <label v-if="id === 5"><input type="checkbox" v-model="failure" /> 模拟 404</label>
      <div class="row">
        <button class="cta" @click="pending ? clear() : run()">
          {{ pending ? '停止' : visible ? '重新运行' : '运行示例' }}</button
        ><button v-if="visible" class="link" @click="clear">隐藏结果</button
        ><button class="link" @click="restore">还原</button>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <div v-if="visible" class="preview" :class="{ chartResult: id === 3 }" aria-live="polite">
        <template v-if="id === 1"
          ><h3>{{ message }}</h3>
          <button class="link" @click="update('Message Changed!')">改变消息</button>
          <input
            type="text"
            aria-label="新消息"
            v-model="draft"
            maxlength="120"
            placeholder="输入你的消息"
            @keydown.enter="update(draft)"
          />
          <button class="rim" @click="update(draft)">更新消息</button>
          <p v-if="message !== input">最新消息　{{ message }}</p>
          <h4>消息历史</h4>
          <ol>
            <li v-for="(item, i) in history" :key="i">{{ item }}</li>
          </ol></template
        >
        <ChartDemo v-else-if="id === 3" :values="values" :key="values.join(',')" />
        <pre v-else tabindex="0">{{ output }}</pre>
      </div>
      <dialog ref="archive" @close="archiveOpen = false" aria-label="对照初始图">
        <button class="rim" @click="archive?.close()">关闭 ×</button>
        <h3>初始记录</h3>
        <ChartDemo v-if="archiveOpen" :values="week" /><template v-if="archiveOpen && values.length"
          ><h3>本次执行</h3>
          <ChartDemo :values="values"
        /></template>
      </dialog>
      <dialog ref="source" aria-label="示例代码">
        <button class="rim" @click="source?.close()">关闭 ×</button
        ><SourcePane :code="code" :editable="false" />
      </dialog>
    </section>
  </div>
</template>
<style scoped>
h2 {
  margin-bottom: 10px;
}
.workspace {
  display: grid;
  grid-template-columns: 1.12fr 1fr;
  margin-top: 22px;
  background: var(--panel);
  box-shadow: 0 14px 50px #2935740a;
}
section {
  min-width: 0;
}
pre {
  font:
    15px/1.8 Consolas,
    monospace;
  tab-size: 2;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  overflow: auto;
  margin: 0;
}
.result {
  scroll-margin-top: 18px;
  padding: clamp(16px, 2.5vw, 48px);
  overflow-wrap: anywhere;
}
.chartResult {
  min-height: 338px;
}
.preview {
  animation: reveal 0.35s ease-out;
  margin-top: 20px;
  border-top: 1px solid var(--line);
  padding-top: 16px;
}
.preview pre {
  max-height: 420px;
}
.sub,
h4,
.row,
details,
[role='alert'] {
  margin-top: 18px;
}
label {
  display: block;
  margin-top: 15px;
}
input[type='text'] {
  padding: 12px;
  background: var(--fog);
  border: 1px solid var(--line);
  width: 100%;
  margin: 10px 0;
  border-radius: 5px;
}
[role='alert'] {
  color: #ff938f;
}
summary {
  cursor: pointer;
}
@media (max-width: 850px) {
  .workspace {
    display: block;
  }
}
@keyframes reveal {
  from {
    opacity: 0.35;
    transform: translateY(8px);
  }
}
.source {
  display: none;
}
.title {
  margin-bottom: 4px;
}
.title h2 {
  margin: 0 auto 0 0;
}
.result {
  padding: 16px 22px;
}
.workspace {
  margin-top: 14px;
  --plot-size: clamp(125px, calc(100svh - 566px), 270px);
}
.workspace :deep(.editor) {
  height: clamp(292px, calc(100svh - 396px), 700px);
}
.chartResult {
  min-height: 0;
}
.sub,
h4,
.row:not(.title),
[role='alert'],
.preview,
label {
  margin-top: 8px;
}
input[type='text'] {
  margin: 5px 0;
  padding: 8px 12px;
}
.preview {
  padding-top: 8px;
  max-height: clamp(150px, calc(100svh - 532px), 460px);
  overflow: auto;
}
.preview.chartResult {
  max-height: none;
}
.preview pre {
  max-height: none;
}
.preview ol {
  margin: 4px 0;
}
@media (max-width: 850px) {
  .source {
    display: block;
  }
  .workspace:not(.js) > .script {
    display: none;
  }
  .workspace.js :deep(.editor) {
    height: clamp(124px, calc(100svh - 602px), 310px);
  }
  .workspace {
    --plot-size: clamp(120px, calc(100svh - 586px), 285px);
    margin-top: 9px;
  }
  .workspace :deep(header) {
    padding: 7px 12px;
    font-size: 14px;
  }
  .result {
    padding: 12px;
  }
  .result h3 {
    font-size: 17px;
  }
  .title {
    gap: 8px;
  }
  .title h2 {
    font-size: 19px;
  }
  .title button {
    font-size: 14px;
  }
  .preview {
    max-height: clamp(150px, calc(100svh - 570px), 330px);
  }
  .js .preview {
    max-height: 108px;
  }
}
.result {
  padding: 12px 16px;
}
.result .sub {
  line-height: 1.45;
  margin-top: 5px;
}
.preview {
  max-height: clamp(136px, calc(100svh - 583px), 450px);
}
.workspace {
  --plot-size: clamp(110px, calc(100svh - 595px), 265px);
}
.preview:not(.chartResult) h3 {
  display: inline-block;
  margin-right: 18px;
}
@media (max-width: 850px) {
  .workspace {
    margin-top: 5px;
  }
  .result {
    padding: 9px 12px;
  }
  .js .preview {
    max-height: 94px;
  }
  .result .row {
    gap: 12px;
  }
  .prompt {
    line-height: 1.55;
  }
}
@media (max-height: 750px) {
  .result .row,
  .preview {
    margin-top: 4px;
  }
  .result {
    padding-block: 8px;
  }
  .preview {
    padding-top: 4px;
  }
  .result label {
    margin-top: 4px;
  }
  .result input[type='text'] {
    margin: 4px 0;
  }
  .workspace {
    margin-top: 6px;
  }
}
</style>
