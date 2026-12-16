import { computed, shallowRef, onBeforeUnmount } from 'vue'
import { week, days } from '../space/ink'

export interface Specimen {
  kind: number
  topic: number
  active: number
  tags: string[]
  values: number[]
  selected: number
  limit: number
  broken: boolean
  pulse: number
  loopStep?: number
}
export const guide = [
  [
    '一条消息怎样更新两个视图？',
    '改写父组件的数据，观察两个子组件。断开其中一条绑定，再改一次，比较两份读数。',
  ],
  [
    '哪一段代码先执行？',
    '主程序、Promise 回调和定时器都要用同一个执行栈。让它们依次入栈，核对控制台的输出顺序。',
  ],
  [
    '数据点为什么在这里？',
    '上下拖动圆点，改变某一天的数值。拆开图层，从记录、刻度到 ZRender 的绘制结果逐层核对。',
  ],
  ['能不能先造一批样本？', '先定规则，再生成三条年龄记录。改小上限，看看哪些数字不再可能出现。'],
  [
    '一次请求经过哪些地方？',
    '向本地适配器发送 GET 请求。设置一次失败，再重试，观察响应拦截器走了哪条分支。',
  ],
]
export const notes = [
  [
    'Vue 3 用 Proxy 跟踪响应式对象的属性读取。写入新值会通知用到它的视图，静态快照保持旧值。',
    '父组件用 props 下发数值。子组件发出事件，父组件处理后把新值传回。两个实例可以共用同一份状态。',
    '渲染函数产生新虚拟节点。比较前后两棵树时，只有内容变化的文本需要写回 DOM。',
    '挂载后能读到组件的 DOM。卸载会移除实例，再次挂载会用当前的父组件数据创建新实例。',
    'v-if 决定是否创建节点，v-show 用 CSS 改变显示。隐藏时比较组件是否仍然挂载。',
  ],
  [
    '当前脚本先输出 A 并安排两个回调，再输出 B。脚本结束后先清空微任务，再取已到期的定时器任务。',
    '读取 obj.rate 会先查对象自身，再沿原型链查找。给对象写入同名属性会遮住原型上的值。',
    '创建计数器的函数已经返回，内部函数仍能读写原来的局部变量。新建的计数器拥有独立的环境。',
  ],
  [
    'ZRender 管理图形元素，再由 Canvas 或 SVG 绘制。上下拖动圆点，切换画笔，对照同一组点的位置。',
    '横轴使用七个有序分类。把某一天的数值写入系列数组中同一个索引，其他六天保持原值。',
    '纵轴从 0 到上限等距划分。高度占比等于值除以上限。改变量程，比较同一个点的相对高度。',
  ],
  [
    '属性名 age 后的范围限定整数上下界。模板中的 1 指定数字类型，每个对象会生成一个年龄。',
    'Mock.js 1.1.0 的浏览器拦截依赖 XMLHttpRequest。这里在本地比较路径，模拟命中或放行，不发送请求。',
    '相同规则可以产生不同样本。把上限也设为 18，再生成一次，观察随机性怎样消失。',
  ],
  [
    '在这个本地演示里，GET 把 ID 作为参数交给适配器。请求返回 Promise，成功和失败进入不同分支。',
    '请求拦截器补上课堂标识。响应拦截器记录成功或拒绝。断开标识时，适配器会拒绝这次请求。',
    '适配器负责具体的传输。这里用本地函数模拟成功或 404，失败时保留 ID，可以修复再重试。',
  ],
]
const loop = [
  ['script', '—', '—', '尚未开始'],
  ['script', 'then', 'timer', 'A'],
  ['script', 'then', 'timer', 'A B'],
  ['then', '—', 'timer', 'A B C'],
  ['timer', '—', '—', 'A B C D'],
  ['—', '—', '—', '执行完毕　A B C D'],
]
type Controls = {
  action: string
  other: string
  readout: string
  tags: string[]
  active: number
  broken?: boolean
}
function initial() {
  return {
    topic: 0,
    n: 15,
    old: 15,
    bound: true,
    mounted: true,
    show: true,
    ifMode: true,
    step: 0,
    own: false,
    count: 0,
    values: week.slice(),
    day: 4,
    limit: 300,
    svg: true,
    high: 60,
    ages: [] as number[],
    hit: true,
    missing: false,
    id: 123,
    auth: true,
    fail: false,
    status: '就绪',
    events: [] as string[],
    pulse: 0,
  }
}
export type LessonState = ReturnType<typeof initial>
export function useLesson(kind: number, series?: number[]) {
  const data = shallowRef({ ...initial(), values: kind === 3 && series ? series : week.slice() }),
    s = computed(() => data.value)
  const history = shallowRef<ReturnType<typeof initial>[]>([])
  const pending = shallowRef(false)
  let revision = 0
  function stop() {
    revision++
    pending.value = false
  }
  onBeforeUnmount(stop)
  function commit(fields: Partial<ReturnType<typeof initial>>, record = true) {
    const prev = data.value
    if (record) history.value = [...history.value.slice(-24), prev]
    data.value = { ...prev, ...fields, pulse: prev.pulse + 1 }
  }
  function undo() {
    stop()
    const prev = history.value.at(-1)
    if (prev) {
      history.value = history.value.slice(0, -1)
      data.value = prev
    }
  }
  function reset() {
    stop()
    commit({ ...initial(), topic: s.value.topic })
  }
  function topic(i: number) {
    if (s.value.topic === i) return
    stop()
    if (kind === 1) commit({ topic: i, old: s.value.n, bound: true, mounted: true, show: true })
    else if (kind === 4) commit({ topic: i, hit: true, missing: false, ages: [], events: [] })
    else if (kind === 5) commit({ topic: i, status: '就绪', fail: false, auth: true, events: [] })
    else commit({ topic: i })
  }
  const controls = computed<Controls>(() => {
    const a = s.value,
      t = a.topic
    if (kind === 1) {
      const b = a.mounted && (a.show || !a.ifMode)
      const value = !b ? '卸载' : !a.show ? '隐藏' : String(a.bound ? a.n : a.old)
      const delta = a.n !== a.old
      const tags = [
        'ref  ' + a.n,
        'A   ' + a.n,
        'B   ' + value,
        b ? 'mounted' : 'off',
        a.ifMode ? 'v-if' : 'v-show',
      ]
      const [action, other, readout] = [
        [
          '写入 +1',
          a.bound ? '断开 B' : '绑定 B',
          'A = ' + a.n + '　B = ' + value + (a.bound ? '　共享状态' : '　保留快照'),
        ],
        [
          '子组件发出 +1',
          a.bound ? '断开 B' : '绑定 B',
          'emit → 父组件 ' + a.n + (a.bound && b ? ' → A / B' : ' → A'),
        ],
        [
          '更新文本',
          '不改值再比较',
          '文本更新 ' + (delta ? 1 + Number(b && a.bound) : 0) + ' 处　A ' + a.old + ' → ' + a.n,
        ],
        [b ? '卸载 B' : '挂载 B', '父级 +1', b ? 'B 已挂载 · ' + value : 'B 已卸载 · DOM 已移除'],
        [
          a.show ? '隐藏 B' : '显示 B',
          a.ifMode ? '改用 v-show' : '改用 v-if',
          tags[4] + '　B ' + value + ' · ' + (b ? '实例保留' : '无实例'),
        ],
      ][t]
      return { action, other, readout, tags, active: t, broken: !b || !a.bound }
    }
    if (kind === 2) {
      if (t === 1)
        return {
          action: a.own ? '删除自身属性' : '写入自身属性',
          other: '改变原型值',
          tags: [a.own ? 'obj · 8' : 'obj · —', 'proto · ' + a.n, 'null'],
          active: a.own ? 0 : 1,
          readout: 'obj.rate = ' + (a.own ? 8 : a.n) + '　来自' + (a.own ? '对象自身' : '原型'),
          broken: a.own,
        }
      if (t === 2)
        return {
          action: '调用计数器',
          other: '新建计数器',
          tags: ['make()', 'n = ' + a.count, 'next()'],
          active: a.count ? 2 : 1,
          readout: '闭包内 n = ' + a.count + '　下次返回 ' + (a.count + 1),
        }
      const [stack, micro, timer, readout] = loop[a.step]
      return {
        action: a.step === 5 ? '从头执行' : '执行一步',
        other: '回到开头',
        tags: [stack, 'μ  ' + micro, 'T  ' + timer],
        active: [0, 0, 0, 1, 2, 0][a.step],
        readout: '输出　' + readout,
      }
    }
    if (kind === 3) {
      const n = a.values[a.day],
        r = ((n / a.limit) * 100).toFixed(1)
      return {
        action: '下一天',
        other:
          t === 0
            ? a.svg
              ? '换 Canvas'
              : '换 SVG'
            : t === 1
              ? '恢复本周'
              : a.limit === 300
                ? '量程 600'
                : '量程 300',
        tags: [a.svg ? 'SVG' : 'Canvas', '[' + a.day + '] ' + n, '0 – ' + a.limit],
        active: t,
        readout: days[a.day] + '　' + n + ' ÷ ' + a.limit + ' = ' + r + '% 轴高',
      }
    }
    if (kind === 4)
      return {
        action: t === 1 ? '匹配路径' : '生成三条',
        other:
          t === 1 ? (a.hit ? '改为 /other' : '改为 /users') : a.high === 18 ? '放宽到 60' : '固定为 18',
        tags: [
          '18 – ' + a.high,
          a.hit ? '/users' : '/other',
          a.ages.length ? a.ages.join(' · ') : '待生成',
        ],
        active: a.ages.length ? 2 : t,
        broken: a.missing,
        readout:
          a.events[0] ||
          (a.missing
            ? '未命中 /users · 不发出网络请求'
            : a.ages.length
              ? 'age　' + a.ages.join('　')
              : '待生成　age|18-' + a.high),
      }
    return {
      action: a.status.startsWith('拒绝') ? '修复并重试' : '发送 GET',
      other: t === 1 ? (a.auth ? '去掉标识' : '补上标识') : a.fail ? '恢复 200' : '模拟 404',
      tags: ['GET ' + a.id, a.auth ? 'X-Class ✓' : 'no header', a.status],
      active: a.events.length ? 2 : t,
      broken: a.status.startsWith('拒绝'),
      readout: a.events.join(' → ') || 'GET /users　ID = ' + a.id,
    }
  })
  const model = computed<Specimen>(() => ({
    kind,
    topic: s.value.topic,
    active: controls.value.active,
    tags: controls.value.tags,
    values: s.value.values,
    selected: s.value.day,
    limit: s.value.limit,
    broken: !!controls.value.broken,
    pulse: s.value.pulse,
    loopStep: kind === 2 ? s.value.step : undefined,
  }))
  function tune(n: number, day: number, record: boolean) {
    const a = s.value
    if (kind === 3) commit({ day, values: a.values.map((x, i) => (i === day ? n : x)) }, record)
    if (kind === 4) commit({ events: [], high: n, ages: [], missing: false }, record)
    if (kind === 5) commit({ id: n, status: '就绪', events: [] }, record)
  }
  function pick(i: number) {
    if (kind === 3 && i >= 10) commit({ day: i - 10, topic: 1 })
    else topic(i)
  }
  async function perform(other = false) {
    if (pending.value) return
    const a = s.value,
      t = a.topic
    if (kind === 1) {
      const update = { n: a.n + 1, old: a.bound ? a.n : a.old }
      if (t === 3)
        commit(other ? update : { mounted: !(a.mounted && (a.show || !a.ifMode)), show: true })
      else if (t === 4)
        commit(other ? { ifMode: !a.ifMode, mounted: true } : { show: !a.show, mounted: true })
      else if (t === 2)
        commit({ old: a.n, n: a.n + Number(!other), mounted: true, bound: true, show: true })
      else
        commit(
          other
            ? { bound: !a.bound, old: a.n, mounted: true, show: true }
            : { ...update, show: true, mounted: true },
        )
    } else if (kind === 2) {
      if (t === 0) commit({ step: other ? 0 : (a.step + 1) % loop.length })
      if (t === 1) commit(other ? { n: a.n + 1 } : { own: !a.own })
      if (t === 2) commit({ count: other ? 0 : a.count + 1 })
    } else if (kind === 3) {
      commit(
        !other
          ? { day: (a.day + 1) % 7 }
          : t === 0
            ? { svg: !a.svg }
            : t === 1
              ? { values: week.slice() }
              : { limit: a.limit === 300 ? 600 : 300 },
      )
    } else if (other) {
      if (kind === 4)
        commit({
          events: [],
          ages: [],
          missing: false,
          ...(t === 1 ? { hit: !a.hit } : { high: a.high === 18 ? 60 : 18 }),
        })
      else commit({ events: [], status: '就绪', ...(t === 1 ? { auth: !a.auth } : { fail: !a.fail }) })
    } else {
      const ticket = ++revision
      pending.value = true
      try {
        if (kind === 4) {
          const { default: Mock } = await import('mockjs')
          if (ticket !== revision) return
          const missing = t === 1 && !a.hit
          const rows: { age: number }[] = missing
            ? []
            : Mock.mock({ 'list|3': [{ ['age|18-' + a.high]: 1 }] }).list
          commit({ events: [], ages: rows.map((r) => r.age), missing, hit: !missing })
        } else {
          const { default: axios } = await import('axios')
          if (ticket !== revision) return
          const repair = a.status.startsWith('拒绝'),
            fail = !repair && a.fail,
            auth = repair || a.auth
          const events = ['GET ' + a.id]
          const client = axios.create({
            adapter: async (config) => {
              if (!config.headers.get('X-Class')) throw Error('403')
              if (fail) throw Error('404')
              return { status: 200, statusText: 'OK', data: { id: a.id }, headers: {}, config }
            },
          })
          client.interceptors.request.use((config) => {
            if (auth) config.headers.set('X-Class', 'USY')
            events.push(auth ? '加标识' : '无标识')
            return config
          })
          client.interceptors.response.use(
            (r) => {
              events.push('成功 ' + r.status)
              return r
            },
            (e: Error) => {
              events.push('拒绝 ' + e.message)
              return Promise.reject(e)
            },
          )
          await client.get('/users', { params: { ID: a.id } }).catch(() => undefined)
          if (ticket === revision) commit({ fail, auth, status: events.at(-1)!, events })
        }
      } catch {
        if (ticket === revision) commit({ events: ['加载失败，请重试'], status: '未连接' })
      } finally {
        if (ticket === revision) pending.value = false
      }
    }
  }
  return { s, controls, model, pending, history, perform, topic, tune, undo, reset, pick }
}
