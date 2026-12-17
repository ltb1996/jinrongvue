<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef } from 'vue'
import { useSequence } from '../atlas/exhibition'
import { names, knowledge } from '../atlas/course'
import Mast from '../atlas/Mast.vue'
const Walkthrough = defineAsyncComponent(() => import('../atlas/Walkthrough.vue'))
const walkthrough = shallowRef(false)
const active = shallowRef(0)
const path = [3, 4, 1, 0, 2]
useSequence(5800, (n) => (active.value = path[n % path.length]))
const reading = shallowRef<HTMLDialogElement>()
const summary = [
  '状态更新后，重新绘制用到它的视图。',
  '整理字段、计算占比，再交给图表。',
  '把分类和读数画成可以点选的图形。',
  '按照模板生成模拟记录。',
  '发起请求，并把成功或失败交回页面。',
]
const nodes = [
  [0.48, 0.21],
  [0.55, 0.81],
  [0.85, 0.46],
  [0.14, 0.78],
  [0.17, 0.38],
]
const roles = ['视图状态', '数据处理', '图表渲染', '模拟数据', '接口请求']
const links = [
  [0, 2, 'Vue 把响应式数据传入图表，数据变化时更新绘图选项。'],
  [1, 0, 'Vue 组件用 JavaScript 组织状态与事件。'],
  [1, 2, '把记录转成横轴和系列数组，再交给 ECharts 绘制。'],
  [3, 4, '原项目用 Mock.js 拦截模拟请求，演示接口返回。'],
  [4, 0, '组件收到 Axios 响应后，用返回值更新页面状态。'],
] as const
const focused = computed(() => links.filter(([a, b]) => a === active.value || b === active.value))
</script>
<template>
  <main class="academy">
    <Mast />
    <div class="wrap">
      <header>
        <h1 class="lead">核心技术关系图</h1>
        <button class="trace" @click="walkthrough = true">跟踪一条放款记录　▷</button>
      </header>
      <Walkthrough v-if="walkthrough" @close="walkthrough = false" />
      <div class="grid">
        <section class="map" aria-label="选择技术节点">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line
              v-for="[a, b] in links"
              :key="a + '-' + b"
              :x1="nodes[a][0] * 100"
              :x2="nodes[b][0] * 100"
              :y1="nodes[a][1] * 100"
              :y2="nodes[b][1] * 100"
              :class="{ pulse: a === active || b === active }"
            />
          </svg>
          <button
            v-for="([x, y], i) in nodes"
            :key="i"
            :aria-pressed="active === i"
            :style="{ left: x * 100 + '%', top: y * 100 + '%' }"
            @click="active = i"
            @focus="active = i"
          >
            <span
              ><svg class="glyph" viewBox="0 0 40 30" aria-hidden="true">
                <path
                  v-for="j in 3"
                  :key="j"
                  :d="
                    [
                      'M4 2L20 15L36 2',
                      'M6 3L14 10L6 17M21 17H34',
                      'M3 17L14 4L24 13L37 5',
                      'M6 5Q20 -1 34 5Q20 13 6 5Z',
                      'M4 5H34L28 0M36 14H6L11 19',
                    ][i]
                  "
                  :transform="'translate(0 ' + (j - 1) * 5 + ')'"
                  :opacity="j === 1 ? 1 : i === 1 || i === 4 ? 0 : 0.7"
                /></svg
              >{{ names[i] }}</span
            >{{ roles[i] }}
          </button>
        </section>
        <article aria-live="polite">
          <div :key="active">
            <h2>{{ names[active] }}</h2>
            <span class="rating">{{ roles[active] }}</span>
            <p class="prose">
              {{ summary[active] }} <button class="link" @click="reading?.showModal()">详读 ↗</button>
            </p>
            <dialog ref="reading" aria-label="技术详情">
              <header>
                <h2>{{ names[active] }}</h2>
                <button class="rim" @click="reading?.close()">关闭 ×</button>
              </header>
              <p class="prose">{{ knowledge[active].description }}</p>
            </dialog>
            <button v-for="[a, b, desc] in focused" :key="desc" @click="active = a === active ? b : a">
              <strong>{{ names[a === active ? b : a] }} ↗</strong> {{ desc }}
            </button>
          </div>
          <div class="row">
            <RouterLink :to="'/teachvue/' + (active + 1)" class="cta">观看课程</RouterLink
            ><RouterLink class="rim" :to="'/lab/' + (active + 1)">进入实验</RouterLink>
          </div>
        </article>
      </div>
      <p class="sub">点选节点查看协作关系。沿放款记录跟踪数据如何从模拟接口进入图表。</p>
    </div>
  </main>
</template>
<style scoped>
main {
  min-height: 100svh;
  background: #090f15;
}
.grid {
  display: grid;
  grid-template-columns: 1.58fr 1fr;
  gap: 4vw;
  align-items: center;
  margin: 36px 0;
}
.map {
  height: clamp(450px, 58vh, 710px);
  position: relative;
  background: radial-gradient(#24313d 0.9px, transparent 1px) center/14px 14px;
  isolation: isolate;
}
.map > svg {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
}
line {
  stroke: #394b5a;
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}
.pulse {
  stroke: var(--blue);
  stroke-dasharray: 7 5;
  animation: dash 1.3s ease-out;
}
@keyframes dash {
  from {
    stroke-dashoffset: 96;
  }
}
.map button {
  position: absolute;
  translate: -50% -50%;
  display: grid;
  justify-items: center;
  font-size: 14px;
  background: #090f15;
  white-space: nowrap;
}
span {
  font-weight: 600;
}
.map span {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 4px;
  width: clamp(88px, 8.2vw, 149px);
  border: 1.5px solid;
  aspect-ratio: 1;
  border-radius: 50%;
  margin-bottom: 8px;
  transition:
    transform 0.33s,
    background 0.4s,
    box-shadow 0.5s;
  font-size: clamp(15px, 1.4vw, 24px);
  letter-spacing: -0.04em;
}
.map button:hover span {
  border-color: var(--blue);
  transform: scale(1.05);
}
.map button[aria-pressed='true'] span {
  background: var(--blue);
  color: #092130;
  box-shadow:
    0 0 0 7px #090f15,
    0 0 0 8px #61b7c5,
    0 0 0 16px #79e6ed14;
}
h2 {
  font-size: clamp(36px, 4vw, 74px);
}
.rating {
  color: var(--blue);
  font-size: 14px;
}
.prose {
  margin: 18px 0;
}
article button {
  text-align: left;
  font-size: 14px;
  padding: 12px 0;
  border-top: 1px solid var(--line);
  width: 100%;
}
strong {
  color: var(--blue);
  margin-right: 5px;
}
article button:hover {
  text-decoration: underline;
}
.row {
  margin-top: 24px;
}
@media (max-width: 930px) {
  .grid {
    display: block;
    margin: 20px 0;
  }
  .map {
    height: 380px;
    margin-bottom: 24px;
  }
  .map span {
    width: 76px;
    font-size: 14px;
  }
  .map button {
    font-size: 12px;
  }
}
@media (max-width: 480px) {
  .map span {
    width: 65px;
    font-size: 12px;
  }
  .map {
    height: 330px;
  }
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
}
.trace {
  color: var(--blue);
  padding: 9px 0;
  border-bottom: 2px solid;
}
.trace:hover {
  color: #e3f9ff;
}
.glyph {
  width: 34%;
  stroke: currentColor;
  stroke-width: 2.4;
  fill: none;
}
.rating {
  display: inline-block;
  margin-top: 6px;
}
.map button[aria-pressed='true'] .glyph {
  animation: reveal 0.43s ease-out;
}
@keyframes reveal {
  from {
    transform: translateY(-8px);
    opacity: 0.3;
  }
}
@media (max-width: 600px) {
  header {
    gap: 6px;
  }
  .trace {
    font-size: 14px;
  }
}
.wrap {
  padding-block: clamp(16px, 3vh, 40px);
}
.grid {
  margin: clamp(10px, 2vh, 24px) 0;
}
.map {
  height: clamp(365px, 56vh, 670px);
}
article button.link,
dialog button.rim {
  border: 0;
  width: auto;
  padding: 0;
}
article .prose {
  margin: 8px 0;
  line-height: 1.7;
}
article .row {
  margin-top: 16px;
}
article button {
  padding-block: 10px;
}
@media (max-width: 930px) {
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  .map {
    height: 390px;
  }
  .map span {
    width: 70px;
  }
}
@media (max-width: 740px) {
  .wrap {
    padding-block: 12px;
  }
  .grid {
    display: block;
    margin: 6px 0;
  }
  .map {
    height: clamp(176px, calc(100svh - 508px), 328px);
    margin: 8px 0;
  }
  .map span {
    width: clamp(54px, 8svh, 70px);
    font-size: 12px;
    margin-bottom: 2px;
  }
  .glyph {
    height: 16px;
  }
  .lead {
    font-size: 23px;
  }
  .trace {
    padding-block: 4px;
  }
  article h2 {
    font-size: 26px;
    display: inline-block;
    margin-right: 12px;
  }
  article button {
    padding: 6px 0;
  }
  article .prose {
    margin: 5px 0;
  }
  article .row {
    margin-top: 9px;
  }
  .sub {
    line-height: 1.5;
  }
}
@media (max-width: 410px) {
  header {
    gap: 4px;
  }
  .trace {
    font-size: 14px;
  }
}
main {
  --blue: #86dafe;
}
.map span {
  background: #101d29;
  border-color: #537490;
}
.map button {
  color: #d5ecfb;
  border-radius: 50%;
}
.map {
  mask-image: linear-gradient(to right, transparent, #000 5%, #000 95%, transparent);
}
.pulse {
  stroke-dasharray: 10 7;
  animation: dash 6s linear infinite;
}
@media (min-width: 931px) {
  .wrap {
    padding-block: 4svh 1.5svh;
    max-width: none;
  }
  .grid {
    margin: 4svh 0 0;
  }
  .map {
    height: min(64svh, 43vw);
  }
  .map button,
  .rating,
  .trace,
  article button {
    font-size: clamp(14px, 1.06vw, 36px);
  }
  .map span {
    width: clamp(88px, 8.25vw, 325px);
  }
  article .prose {
    font-size: clamp(16px, 1.28vw, 40px);
  }
}
</style>
