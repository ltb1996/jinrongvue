<script setup lang="ts">
import { shallowRef, computed, defineAsyncComponent, watch } from 'vue'
import { useSequence, useShow } from '../exhibition'
import { labContent, labIntros, labTheories } from '../practice'
import Plate from '../Plate.vue'
import { days } from '../space/ink'
import Model from '../space/Model.vue'
import { guide, notes, useLesson } from './lessons'
const ChartDemo = defineAsyncComponent(() => import('./ChartDemo.vue'))
const props = defineProps<{ id: number; intro: boolean; series?: number[] }>()
const emit = defineEmits<{ theory: []; series: [values: number[]] }>()
const paper = labContent[props.id - 1].title,
  profile = labIntros[paper],
  theory = labTheories[paper]
const { s, controls, model, pending, history, perform, topic, tune, undo, reset, pick } = useLesson(
  props.id,
  props.series,
)
const { home } = useShow()
const detail = shallowRef(false),
  solid = shallowRef(props.id === 3),
  sheet = shallowRef(0)
const pages = computed(() =>
  props.intro
    ? [guide[props.id - 1][1], profile.description, ...profile.features]
    : [notes[props.id - 1][s.value.topic], current.value.description],
)
function read() {
  sheet.value = 0
  reader.value?.showModal()
}
watch(
  () => s.value.topic,
  () => {
    sheet.value = 0
  },
)
function turn(d: number) {
  sheet.value = Math.max(0, Math.min(pages.value.length - 1, sheet.value + d))
}
const reader = shallowRef<HTMLDialogElement>(),
  stage = shallowRef<InstanceType<typeof Model>>()
const current = computed(() => theory.principles[s.value.topic])
const range = computed(() =>
  props.id === 3
    ? { name: days[s.value.day], min: 1, max: 300, value: s.value.values[s.value.day] }
    : props.id === 4
      ? { name: '年龄上限', min: 18, max: 90, value: s.value.high }
      : { name: '用户 ID', min: 1, max: 200, value: s.value.id },
)
// Let the chart respond to every pointer sample, but save one undo entry per gesture.
let tracking = false
let recorded = false
function begin() {
  tracking = true
  recorded = false
}
function finish() {
  tracking = false
}
function change(e: Event) {
  adjust(s.value.day, Number((e.target as HTMLInputElement).value))
}
function adjust(day: number, n: number) {
  tune(n, day, !tracking || !recorded)
  recorded = true
}
function open(i: number) {
  pick(i)
  if (props.intro) emit('theory')
}
function switchBy(d: number) {
  topic((s.value.topic + d + theory.principles.length) % theory.principles.length)
}
useSequence(6200, (n) => {
  if (props.id === 3 && !props.intro) {
    switchBy(1)
    stage.value?.present(n)
  }
})
function restart() {
  reset()
  stage.value?.reset()
}
watch(
  () => props.intro,
  () => {
    detail.value = false
  },
)
watch(
  () => s.value.values,
  (values) => {
    if (props.id === 3) emit('series', values)
  },
)
</script>
<template>
  <section
    class="part"
    :class="{ detail }"
    @pointerdown.capture="begin"
    @pointerup.capture="finish"
    @pointercancel.capture="finish"
    @keydown.capture="finish"
  >
    <Plate
      v-if="!solid"
      v-show="!detail"
      class="specimen"
      :s="s"
      :id="id"
      :pending="pending"
      @act="perform"
      @day="open($event + 10)"
    />
    <Model
      v-else
      v-show="!detail"
      ref="stage"
      :data="model"
      :intro="intro"
      @pick="open"
      @adjust="adjust"
    />
    <article>
      <div class="toolbar">
        <button class="link" @click="read">
          {{ home && id === 3 ? '七日练习数列 · 图文研读 ↗' : '图文研读 ↗' }}
        </button>
        <button @click="solid = !solid">{{ solid ? '交互图解' : '立体拆解' }}</button>
        <button v-if="!intro && (id === 2 || id === 3)" class="extra" @click="detail = !detail">
          {{ detail ? '看模型' : id === 2 ? '看代码' : '看实图' }}
        </button>
        <button :disabled="!history.length" @click="undo">撤销</button>
        <button @click="restart">重置</button>
      </div>
      <nav
        v-if="!intro"
        class="topics"
        aria-label="知识点"
        @keydown.left.prevent="switchBy(-1)"
        @keydown.right.prevent="switchBy(1)"
      >
        <button
          v-for="(p, i) in theory.principles"
          :key="p.name"
          :aria-pressed="s.topic === i"
          @click="topic(i)"
        >
          {{ p.name }}
        </button>
      </nav>
      <div aria-live="polite" class="explain">
        <h2 v-if="intro">{{ guide[id - 1][0] }}</h2>
        <p>{{ intro ? guide[id - 1][1] : notes[id - 1][s.topic] }}</p>
      </div>
      <pre v-if="id === 2 && !intro" class="snippet">{{
        [
          "log('A')\nsetTimeout(() => log('D'), 0)\nPromise.resolve().then(() => log('C'))\nlog('B')",
          'const obj = Object.create(proto)\n' +
            (s.own ? 'obj.rate = 8' : 'delete obj.rate') +
            '\nobj.rate',
          'function make() {\n  let n = 0\n  return () => ++n\n}',
        ][s.topic]
      }}</pre>
      <p v-if="id === 2 && !intro && s.topic === 0" class="legend">
        {{
          solid
            ? '左侧 μ · Promise 微任务　右侧 T · 定时器'
            : '点击同步脚本或调度按钮，跟着输出逐步执行。'
        }}
      </p>
      <p v-else-if="intro" class="legend">
        {{ solid ? '拖动旋转，点选部件进入对应原理。' : '点按图中对象，或进入下一步切换知识点。' }}
      </p>
      <div v-if="id === 3 && !intro" class="plot">
        <ChartDemo
          :key="String(s.svg)"
          :values="s.values"
          :limit="s.limit"
          :selected="s.day"
          :renderer="s.svg ? 'svg' : 'canvas'"
          @select="open($event + 10)"
        />
      </div>
      <label v-if="id >= 3" class="range"
        >{{ range.name }}
        <input
          type="range"
          :min="range.min"
          :max="range.max"
          :value="range.value"
          :disabled="pending"
          @input="change"
        />
        <b>{{ range.value }}</b></label
      >
      <output :class="{ failure: model.broken }">{{ controls.readout }}</output>
      <div class="actions">
        <button class="cta" :disabled="pending" @click="perform()">{{ controls.action }}</button>
        <button class="rim" :disabled="pending" @click="perform(true)">{{ controls.other }}</button>
      </div>
    </article>
    <dialog
      ref="reader"
      aria-label="图文研读"
      @keydown.left.prevent="turn(-1)"
      @keydown.right.prevent="turn(1)"
    >
      <header>
        <h2>{{ intro ? profile.title : current.name }}</h2>
        <button class="rim" @click="reader?.close()">关闭 ×</button>
      </header>
      <div class="reading">
        <div>
          <p class="sub">
            {{ sheet === 0 ? '实验导读' : '课件原文' }}　{{ sheet + 1 }} / {{ pages.length }}
          </p>
          <p class="prose">{{ pages[sheet] }}</p>
          <div class="row">
            <button class="rim" :disabled="!sheet" @click="turn(-1)">上一页</button>
            <button class="rim" :disabled="sheet === pages.length - 1" @click="turn(1)">下一页</button>
          </div>
        </div>
        <Plate
          :key="s.topic"
          :s="s"
          :id="id"
          :pending="pending"
          @act="perform"
          @day="pick($event + 10)"
        />
      </div>
      <div class="row lab-actions">
        <button :disabled="pending" class="rim" @click="perform(true)">{{ controls.other }}</button>
        <button class="link" @click="restart">恢复初始值</button>
        <span>{{ controls.readout }}</span>
      </div>
    </dialog>
  </section>
</template>
<style scoped>
.part {
  display: grid;
  grid-template-columns: minmax(0, 1.42fr) minmax(368px, 1fr);
  gap: clamp(26px, 4vw, 80px);
  min-height: clamp(390px, calc(100svh - 288px), 830px);
}
article {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: clamp(12px, 2.2vh, 28px);
}
.toolbar,
header,
.topics,
.range,
.actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.toolbar {
  font-size: 14px;
  color: var(--quiet);
  gap: 20px;
}
.toolbar .link,
header h2 {
  margin-right: auto;
}
.topics {
  flex-wrap: wrap;
  gap: 6px;
}
.topics button {
  font-size: 15px;
  background: #1b2932;
  padding: 7px 11px;
  border-radius: 22px;
}
.topics button[aria-pressed='true'] {
  background: #285564;
  color: white;
}
h2 {
  font-size: clamp(24px, 2.35vw, 48px);
  margin-bottom: 14px;
}
.explain {
  font-size: clamp(16px, 1.16vw, 20px);
  line-height: 1.82;
}
.legend {
  color: var(--quiet);
  font-size: 14px;
}
.range input {
  flex: 1;
  accent-color: var(--blue);
  height: 26px;
}
.range b {
  color: var(--blue);
  min-width: 2em;
}
output {
  display: block;
  color: #a5e0ff;
  border-left: 3px solid currentColor;
  padding-left: 12px;
  font-weight: 600;
  font-size: 17px;
}
.failure {
  color: #ffa98f;
}
.plot {
  background: var(--panel);
  border-radius: 12px;
  --plot-size: clamp(105px, 17vh, 205px);
}
dialog {
  max-width: min(800px, 94vw);
}
dialog p,
dialog header,
li {
  margin-bottom: 18px;
}
@media (max-height: 800px) {
  article {
    gap: 11px;
  }
  .explain {
    line-height: 1.62;
  }
  .part {
    min-height: calc(100svh - 248px);
  }
}
.snippet {
  font:
    15px/1.55 Consolas,
    monospace;
  color: #8ed6ff;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin: 0;
}
@media (max-width: 880px) {
  .part {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-height: auto;
  }
  .specimen {
    height: clamp(202px, calc(100svh - 573px), 425px);
  }
  article {
    gap: 10px;
  }
  .explain {
    line-height: 1.6;
  }
  .toolbar button {
    min-height: 28px;
  }
  .topics {
    gap: 5px;
  }
  .topics button {
    font-size: 14px;
    padding: 5px 9px;
  }
  output {
    font-size: 16px;
  }
  .plot {
    --plot-size: 96px;
  }
  h2 {
    margin: 0 0 6px;
  }
  .part:has(.plot) .specimen {
    height: clamp(186px, calc(100svh - 631px), 367px);
  }
}
@media (max-width: 880px) and (max-height: 790px) {
  .part {
    gap: 6px;
  }
  .specimen {
    height: 192px;
  }
  article {
    gap: 6px;
  }
  .plot {
    --plot-size: 80px;
  }
}
.extra {
  display: none;
}
@media (max-width: 880px) {
  .extra {
    display: block;
    color: var(--blue);
  }
  .toolbar {
    gap: 14px;
  }
  .part:not(.detail) .snippet {
    display: none;
  }
  .part.detail .plot {
    --plot-size: min(32svh, 300px);
  }
  .part.detail .snippet {
    background: var(--panel);
    padding: 18px;
    border-radius: 14px;
  }
}
@media (max-width: 880px) and (max-height: 820px) {
  .part:not(.detail) .plot {
    display: none;
  }
}
@media (min-width: 881px) {
  .plate.specimen {
    display: grid !important;
  }
  .specimen:not(.plate) {
    display: block !important;
  }
}
@media (max-width: 880px) {
  .part {
    gap: 9px;
  }
  article {
    gap: 8px;
  }
  .specimen {
    height: clamp(190px, calc(100svh - 594px), 410px);
  }
}
@media (max-width: 880px) and (max-height: 790px) {
  .part {
    gap: 6px;
  }
  article {
    gap: 5px;
  }
  h2 {
    font-size: 22px;
  }
  .specimen {
    height: clamp(180px, calc(100svh - 498px), 260px);
  }
}
.reading {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 28px;
}
dialog {
  max-width: min(94vw, 1030px);
  max-height: 96dvh;
}
.lab-actions {
  overflow-wrap: anywhere;
  font-size: 14px;
  margin-top: 16px;
}
.plate.specimen {
  view-transition-name: artifact;
}
@media (max-width: 880px) {
  .reading {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .reading p {
    font-size: 14px;
    line-height: 1.6;
  }
  .lab-actions {
    gap: 8px;
    margin-top: 10px;
  }
  .toolbar {
    gap: 10px;
    font-size: 13px;
  }
  dialog {
    padding: 15px;
  }
  dialog p,
  dialog header {
    margin-bottom: 9px;
  }
  dialog .rim {
    min-height: 34px;
    padding: 5px 9px;
  }
  dialog .plate {
    min-height: 177px;
  }
  dialog h2 {
    font-size: 18px;
  }
  .reading .prose {
    max-height: 23svh;
    overflow: auto;
  }
}
</style>
