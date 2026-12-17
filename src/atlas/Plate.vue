<script setup lang="ts">
import { computed } from 'vue'
import { days } from './space/ink'
import type { LessonState } from './lab/lessons'
const props = defineProps<{ id: number; s: LessonState; pending: boolean }>()
const emit = defineEmits<{ act: [alternate: boolean]; day: [i: number] }>()
const b = computed(() =>
  !props.s.mounted || (!props.s.show && props.s.ifMode)
    ? '已移除'
    : !props.s.show
      ? '已隐藏'
      : props.s.bound
        ? props.s.n
        : props.s.old,
)
const events = [
  '准备执行脚本',
  '输出 A · 登记回调',
  '输出 B · 脚本结束',
  '执行 Promise 回调',
  '执行定时器回调',
  '本轮结束',
]
const coords = computed(() =>
  props.s.values.map((n, i) => [28 + i * 46, 126 - (105 * n) / props.s.limit]),
)
const ctrl = computed(
  () =>
    [
      [],
      ['更改状态', '子组件发出事件', '重绘文本', '切换挂载状态', '切换可见性'],
      ['调度下一步', '切换自身属性', '执行闭包'],
      ['选择下一天', '选择下一天', '选择下一天'],
      ['按模板抽样', '检查是否命中', '重新抽样'],
      ['提交到适配器', '提交到适配器', '提交到适配器'],
    ][props.id][props.s.topic],
)
const status = computed(() => props.s.status)
</script>
<template>
  <figure class="plate" :class="'p' + id">
    <div class="sheet">
      <template v-if="id === 1">
        <template v-if="s.topic === 2">
          <div class="pair">
            <div class="box">
              上一次渲染<b>&lt;p&gt; {{ s.old }} &lt;/p&gt;</b>
            </div>
            <div class="box" :class="{ hot: s.old !== s.n }">
              这次渲染<b>&lt;p&gt; {{ s.n }} &lt;/p&gt;</b>
            </div>
          </div>
          <p>↓　{{ s.n === s.old ? '相同，跳过写入' : '文本变化，更新 A 和 B' }}</p>
        </template>
        <template v-else>
          <button class="source" @click="emit('act', s.topic === 3)">
            父组件　<span>count = {{ s.n }}</span
            >　↗
          </button>
          <svg viewBox="0 0 320 36" class="branch" preserveAspectRatio="none" aria-hidden="true">
            <path d="M160 0V16H80V35" />
            <path d="M160 16H240V35" :class="{ cut: !s.bound || typeof b === 'string' }" />
            <path v-if="s.topic === 1" class="back" d="M72 35V8H150" />
          </svg>
          <div class="pair">
            <button class="box" :disabled="s.topic === 4" @click="emit('act', s.topic === 3)">
              组件 A　{{ s.topic === 1 ? '↑ emit' : '↓ props' }}<b :key="s.n">{{ s.n }}</b>
            </button>
            <button
              class="box"
              :class="{ mute: !s.bound || typeof b === 'string' }"
              @click="emit('act', s.topic < 2)"
            >
              组件 B　{{ s.topic === 4 ? (s.ifMode ? 'v-if' : 'v-show') : s.bound ? '↓ props' : '快照'
              }}<b :key="b">{{ b }}</b>
            </button>
          </div></template
        >
      </template>
      <template v-else-if="id === 2">
        <template v-if="s.topic === 0">
          <div class="queue">
            <button class="box" :class="{ hot: s.step < 2 }" @click="emit('act', false)">
              同步脚本<b>{{ ['A · B', 'B', '完成', '完成', '完成', '完成'][s.step] }}</b>
            </button>
            <div class="box" :class="{ hot: s.step === 3 }">
              微任务<b>{{
                s.step === 1 || s.step === 2 ? 'C · then' : s.step === 3 ? 'C 出队' : '—'
              }}</b>
            </div>
            <div class="box" :class="{ hot: s.step === 4 }">
              定时器<b>{{ s.step > 0 && s.step < 4 ? 'D · 等待' : s.step === 4 ? 'D 出队' : '—' }}</b>
            </div>
          </div>
          <div class="terminal">
            ›　<span v-for="l in 'ABCD'.slice(0, s.step)" :key="l">{{ l }}</span
            >　{{ events[s.step] }}
          </div>
        </template>
        <template v-else-if="s.topic === 1"
          ><div class="pair">
            <button @click="emit('act', false)" class="box" :class="{ hot: s.own }">
              obj.rate<b>{{ s.own ? 8 : '找不到 ↗' }}</b></button
            ><button @click="emit('act', true)" class="box" :class="{ hot: !s.own }">
              proto.rate<b>{{ s.n }}</b>
            </button>
          </div>
          <p>{{ s.own ? '在对象自身停下' : '继续沿原型链读取' }}　→　{{ s.own ? 8 : s.n }}</p></template
        >
        <template v-else
          ><div class="scope">
            <span>make() 留下的环境</span><b :key="s.count">n = {{ s.count }}</b>
            <button class="source" @click="emit('act', false)">next()　→　++n</button>
          </div></template
        >
      </template>
      <template v-else-if="id === 3">
        <svg class="curve" viewBox="0 0 332 150" role="img" aria-label="七条记录在统一量程下的坐标">
          <path d="M21 16H319M21 71H319M21 126H319" stroke="#b1c0d4" stroke-dasharray="4" />
          <polyline
            :points="coords.map((pt) => pt.join(',')).join(' ')"
            fill="none"
            stroke="#80c9ff"
            stroke-width="2.5"
          />
          <g v-for="([x, y], i) in coords" @click="emit('day', i)" :transform="'translate(' + x + ' 0)'">
            <path v-if="i === s.day" :d="'M0 ' + y + 'V126'" stroke="#df6845" stroke-dasharray="2" />
            <circle :cy="y" :r="i === s.day ? 6 : 4" :fill="i === s.day ? '#ff9a65' : '#80c9ff'" />
            <text :y="y - 8" text-anchor="middle">{{ s.values[i] }}</text>
            <text y="144" text-anchor="middle">{{ days[i] }}</text>
          </g>
        </svg>
      </template>
      <template v-else-if="id === 4">
        <template v-if="s.topic === 1"
          ><div class="pair">
            <button class="box" @click="emit('act', true)">
              请求路径<b>{{ s.hit ? '/users' : '/other' }}</b>
            </button>
            <div class="box" :class="{ mute: s.missing }">
              规则 /users<b>{{ s.missing ? '未命中' : s.ages.length ? '已命中' : '待匹配' }}</b>
            </div>
          </div></template
        >
        <template v-else
          ><div class="rule">
            age | <strong>18</strong> — <strong>{{ s.high }}</strong
            >　× 3
          </div>
          <div class="ruler">
            <i
              v-for="(age, i) in s.ages"
              :style="{ left: ((age - 18) / 72) * 100 + '%', top: 3 + i * 4 + 'px' }"
            /><span :style="{ width: ((s.high - 18) / 72) * 100 + '%' }" /></div
        ></template>
        <div class="queue">
          <div class="box" v-for="i in 3" :key="s.pulse + '-' + i">
            记录 0{{ i }}<b>{{ s.ages[i - 1] ?? '—' }}</b>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="pipeline">
          <button class="box" @click="emit('act', false)">
            请求<b>GET {{ s.id }}</b></button
          ><span>→</span>
          <button
            class="box"
            :disabled="s.topic !== 1"
            :class="{ mute: !s.auth }"
            @click="emit('act', true)"
          >
            {{ s.topic === 1 ? '拦截器' : '请求头' }}<b>{{ s.auth ? 'X-Class' : '缺标识' }}</b></button
          ><span>→</span>
          <button class="box" @click="emit('act', false)">
            本地适配器<b>{{ s.fail ? '模拟 404' : '模拟 200' }}</b>
          </button>
        </div>
        <div class="pair">
          <div class="branchEnd" :class="{ yes: status.includes('200') }">
            成功　{{ status.includes('200') ? '200' : '—' }}
          </div>
          <div class="branchEnd" :class="{ no: status.includes('拒绝') }">
            失败　{{ status.includes('拒绝') ? status.slice(-3) : '—' }}
          </div>
        </div>
      </template>
      <button class="run" :disabled="pending" @click="emit('act', false)">
        {{
          id === 5 && status.includes('拒绝')
            ? '修复后再发'
            : id === 2 && !s.topic && s.step === 5
              ? '重跑脚本'
              : ctrl
        }}　→
      </button>
    </div>
  </figure>
</template>
<style scoped>
.plate {
  --accent: #7ee2c9;
  --tint: #14302c;
  display: grid;
  align-items: center;
  padding: 6%;
  min-width: 0;
  color: #e0edfa;
  background:
    radial-gradient(#92c4d52b 0.75px, transparent 0.85px) center/15px 15px,
    linear-gradient(138deg, #101921, var(--tint));
  border-radius: 15px;
  border: 1px solid #a4bed638;
  container-type: inline-size;
}
.p2 {
  --accent: #c8bbf7;
  --tint: #231f33;
}
.p3 {
  --accent: #9ac5ff;
  --tint: #15273c;
}
.p4 {
  --accent: #ffc78b;
  --tint: #2c2017;
}
.p5 {
  --accent: #81d7fb;
  --tint: #112c37;
}
.sheet {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  min-width: 0;
  font-size: clamp(13px, 3.1cqw, 22px);
  gap: 1em;
}
.box,
.source,
.scope {
  background:#19252f;
  padding: 1.05em 0.35em;
  text-align: center;
  border: 1px solid #60768661;
  box-shadow: 0 4px 20px #30446e0d;
  border-radius: 0.5em;
  min-width: 0;
  overflow-wrap: anywhere;
}
.source {
  color:#111b22;
  background:var(--accent);
  padding: 0.72em 1.36em;
}
.branch {
  width: 100%;
  height: 3.4em;
  fill: none;
  stroke: var(--accent);
  stroke-width: 1.4;
  stroke-dasharray: 4 2;
  animation: trace 1.6s linear infinite;
  margin: -1em 0;
}
@keyframes trace {
  to {
    stroke-dashoffset: -24;
  }
}
.branch .cut {
  stroke: #bf543e;
  stroke-dasharray: 3 14;
}
.back {
  stroke: orange;
  animation: trace 0.9s infinite reverse;
}
.queue,
.pair,
.pipeline {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: center;
  gap: 0.7em;
}
.pair {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.pipeline {
  grid-template-columns: 1fr auto 1fr auto 1fr;
  gap: 0.15em;
}
b {
  display: block;
  color: var(--accent);
  font:
    600 1.5em/1.3 Consolas,
    monospace;
  margin-top: 0.27em;
  animation: read 0.4s both;
}
@keyframes read {
  from {
    opacity: 0.45;
    transform: translateY(-5px);
  }
}
.p2 b,
.p5 b {
  font-size: 1.06em;
}
.p1 .box b {
  font-size: 1.45em;
}
.terminal,
.rule {
  border-radius: 0.4em;
  width: 100%;
  font:
    1em/1.6 Consolas,
    monospace;
  background: #182039;
  color: white;
  padding: 1em;
}
.terminal span {
  color: #b5f8e7;
  display: inline-block;
  animation: read 0.43s;
  margin-right: 0.36em;
}
.scope {
  width: 94%;
  border: 2px dashed var(--accent);
  background: #162534;
}
.scope b {
  margin: 0.6em 0;
}
.rule {
  color: var(--accent);
  background:#19252f;
  text-align: center;
}
.ruler {
  background: #586574;
  height: 4px;
  width: 95%;
  position: relative;
  margin: 0.56em 0 1em;
}
.ruler span {
  display: block;
  background: #257061;
  height: 100%;
}
.ruler i {
  position: absolute;
  background: #c05d14;
  width: 5px;
  height: 5px;
  border-radius: 50%;
}
.hot,
button.box:hover {
  border-color: var(--accent);
  background: var(--tint);
}
.mute {
  border-style: dashed;
  border-color: #ab654d;
  background: #48251e;
}
.branchEnd {
  text-align: center;
  padding: 0.6em;
  background: #192631;
  border-radius: 0.4em;
}
.yes,
.no {
  background: #106b52;
  color: white;
  animation: read 0.5s;
}
.no {
  background: #b33b1a;
}
.run {
  border-bottom: 1px solid;
  font-size: 0.9em;
  color: var(--accent);
  font-weight: 600;
  padding: 0.3em 0;
}
.curve {
  width: 100%;
  max-height: 230px;
  font-size: 11px;
  cursor: pointer;
}
@container (max-width:400px) {
  .sheet {
    font-size: 12px;
    gap: 9px;
  }
  .box,
  .scope,
  .terminal,
  .rule {
    padding: 6px 2px;
  }
  .source {
    padding: 5px 10px;
  }
  .branch {
    height: 23px;
    margin: -9px 0;
  }
  .p1 .box b {
    font-size: 15px;
  }
  .ruler {
    margin: 0 0 7px;
  }
  .run {
    padding: 1px;
  }
  .curve {
    max-height: 114px;
  }
  .p5 b {
    font-size: 11px;
  }
}
@media (max-width: 880px) {
  .plate {
    padding: 8px;
  }
  .sheet {
    font-size: 12px;
    gap: 9px;
  }
  .branch {
    height: 23px;
    margin: -9px 0;
  }
  .box,
  .scope,
  .terminal,
  .rule {
    padding: 6px 2px;
  }
  .source {
    padding: 5px 10px;
  }
  .p1 .box b {
    font-size: 15px;
  }
  .ruler {
    margin: 0 0 7px;
  }
}
</style>
