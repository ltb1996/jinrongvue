<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { echartsresult, labContent } from '../practice'
import Plate from '../Plate.vue'
import SourcePane from './SourcePane.vue'
import Runner from './execute.worker?worker'
const ChartDemo = defineAsyncComponent(() => import('./ChartDemo.vue'))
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
const result = shallowRef<HTMLElement>()
watch(
  [visible, error],
  ([ok, reason]) => {
    if (!ok && !reason) return
    const el = result.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.bottom > innerHeight - 90 || rect.top < 0) {
      el.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }
  },
  { flush: 'post' },
)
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
  <h2>{{ lesson.title }}</h2>
  <p>{{ lesson.description }}。{{ prompts[id - 1] }}</p>
  <div class="workspace">
    <SourcePane :code="code" :editable="id === 2" @change="input = $event" @run="run" />
    <section class="result" ref="result">
      <h3>{{ labels[id - 1] }}</h3>
      <p v-if="id !== 2" class="sub">
        下方参数驱动预设示例。{{ id === 5 ? '仅演示 params 写法，本地适配器响应，无外部请求。' : '' }}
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
      <details v-if="id === 3">
        <summary>静态示例 · 原课件结果</summary>
        <Plate :src="echartsresult" alt="课件折线图" />
      </details>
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
  background: white;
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
  color: #ae1c31;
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
</style>
