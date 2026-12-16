<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { names, knowledge } from '../atlas/course'
import Mast from '../atlas/Mast.vue'
const active = shallowRef(0)
const nodes = [
  [0.48, 0.18],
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
  <main>
    <Mast />
    <div class="wrap">
      <h1 class="lead">核心技术关系图</h1>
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
            @pointerenter="
              (e) => {
                if (e.pointerType === 'mouse') active = i
              }
            "
          >
            <span>{{ names[i] }}</span
            >{{ roles[i] }}
          </button>
        </section>
        <article aria-live="polite">
          <div :key="active">
            <h2>{{ names[active] }}</h2>
            <span class="rating">{{ knowledge[active].price }}</span>
            <p class="prose">{{ knowledge[active].description }}</p>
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
      <p class="sub">连线说明原项目中各技术的协作方式。星级沿用课程重要程度，实验结果仅留在实验区。</p>
    </div>
  </main>
</template>
<style scoped>
main {
  min-height: 100svh;
  background: #edf2ff;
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
  background: radial-gradient(#a3b3e1 0.9px, transparent 1px) center/14px 14px;
  isolation: isolate;
}
svg {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
}
line {
  stroke: #a8b4d8;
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
  background: #edf2ff;
  white-space: nowrap;
}
span {
  font-weight: 600;
}
.map span {
  display: grid;
  place-items: center;
  width: clamp(88px, 8.2vw, 149px);
  border: 1.5px solid;
  aspect-ratio: 1;
  border-radius: 50%;
  margin-bottom: 8px;
  transition:
    background 0.4s,
    box-shadow 0.5s;
  font-size: clamp(15px, 1.4vw, 24px);
  letter-spacing: -0.04em;
}
.map button[aria-pressed='true'] span {
  background: var(--blue);
  color: white;
  box-shadow:
    0 0 0 7px #edf2ff,
    0 0 0 8px #889eed,
    0 0 0 16px #cbd8fe85;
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
  border-top: 1px solid #b5c4e5;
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
</style>
