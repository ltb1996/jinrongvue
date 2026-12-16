<script setup lang="ts">
import { computed, reactive, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Mast from '../atlas/Mast.vue'
import Plate from '../atlas/Plate.vue'
import Experiment from '../atlas/lab/Experiment.vue'
import Exam from '../atlas/lab/Exam.vue'
import { labContent, labIntros, labTheories } from '../atlas/practice'
const route = useRoute(),
  router = useRouter()
const steps = ['技术介绍', '技术理论', '技术实现', '技术习题']
const id = computed(() => Number(route.params.id))
const step = computed(() => Math.max(0, ['1', '2', '3', '4'].indexOf(String(route.query.step))))
const lab = computed(() => labContent[id.value - 1])
const intro = computed(() => labIntros[lab.value.title]),
  theory = computed(() => labTheories[lab.value.title])
const answers = reactive<Record<number, number>[]>(labContent.map(() => ({})))
const locked = shallowRef(false)
function choose(q: number, i: number) {
  if (!locked.value) answers[id.value - 1][q] = i
}
function reset() {
  answers[id.value - 1] = {}
  locked.value = false
}
async function go(section: number) {
  let n = id.value
  if (section < 0) {
    n--
    section = 3
  }
  if (section > 3) {
    n++
    section = 0
  }
  if (n === 0 || n === 6) {
    await router.push(n ? '/index' : '/basicoperate/shoppage')
    return
  }
  await router.push({ path: '/lab/' + n, query: section ? { step: section + 1 } : {} })
  window.scrollTo(0, 0)
  document.querySelector<HTMLElement>('.page')?.focus({ preventScroll: true })
}
</script>
<template>
  <main>
    <Mast />
    <div class="wrap">
      <header class="row">
        <RouterLink class="link" to="/basicoperate/shoppage">实验目录</RouterLink> /
        <h1>{{ lab.title }}</h1>
        <RouterLink class="link" :to="'/teachvue/' + id">回看课程</RouterLink>
      </header>
      <nav aria-label="实验步骤">
        <button
          v-for="(name, i) in steps"
          :key="name"
          :aria-current="i === step ? 'step' : undefined"
          @click="go(i)"
        >
          {{ name }}
        </button>
      </nav>
      <div class="page" tabindex="-1" :key="id + '-' + step">
        <section class="part" v-if="step === 0">
          <article>
            <h2>{{ intro.title }}</h2>
            <p class="prose">{{ intro.description }}</p>
            <ul>
              <li v-for="text in intro.features" :key="text">{{ text }}</li>
            </ul>
          </article>
          <figure>
            <Plate :src="intro.image" :alt="intro.biaoti + '架构图'" />
            <figcaption>{{ intro.biaoti }} 架构图</figcaption>
          </figure>
        </section>
        <template v-else-if="step === 1"
          ><h2>{{ theory.title }}</h2>
          <section v-for="(item, i) in theory.principles" :key="item.name" class="part principle">
            <div>
              <h3>{{ i + 1 }}　{{ item.name }}</h3>
              <p class="prose">{{ item.description }}</p>
            </div>
            <Plate :src="item.vuedetailimg" :alt="item.name" /></section
        ></template>
        <Experiment v-else-if="step === 2" :id="id" />
        <Exam
          v-else
          :id="id"
          :answers="answers"
          :locked="locked"
          @choose="choose"
          @reset="reset"
          @submit="locked = true"
        />
      </div>
    </div>
    <footer>
      <div>
        <button class="rim" @click="go(step - 1)">
          {{ !step ? (id === 1 ? '返回目录' : '上一课习题') : '上一步' }}</button
        ><span>{{ id }} / 5　·　{{ step + 1 }} / 4</span>
        <button class="cta" @click="go(step + 1)">
          {{ step === 3 ? (id === 5 ? '查看项目成果' : '下一课') : '下一步' }}
        </button>
      </div>
    </footer>
  </main>
</template>
<style scoped>
.wrap {
  padding-block: 32px calc(116px + env(safe-area-inset-bottom));
  max-width: 1520px;
}
h1 {
  font-size: clamp(20px, 2vw, 32px);
  margin-right: auto;
}
nav {
  margin: 28px 0 36px;
  display: flex;
  border-bottom: 1px solid var(--line);
}
nav button {
  padding: 14px 0;
  flex: 1;
  color: var(--quiet);
  border-bottom: 3px solid transparent;
}
nav [aria-current],
nav button:hover {
  color: var(--blue);
  border-color: var(--blue);
  font-weight: bold;
}
.part {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5%;
  align-items: start;
}
h2 {
  font-size: clamp(24px, 2.5vw, 43px);
}
.principle {
  padding-block: 36px;
  border-bottom: 1px solid var(--line);
}
h3 {
  font-size: 22px;
  color: var(--blue);
}
.prose {
  margin-top: 20px;
}
li {
  margin-bottom: 14px;
  line-height: 1.85;
}
ul {
  padding-left: 1.2em;
}
figcaption {
  margin-top: 10px;
  color: var(--quiet);
}
.page {
  outline: none;
  animation: paper 0.43s cubic-bezier(0.25, 0.84, 0.26, 1);
}
@keyframes paper {
  from {
    opacity: 0.35;
    transform: translateY(18px);
  }
}
footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-top: 1px solid var(--line);
  z-index: 5;
  padding-bottom: env(safe-area-inset-bottom);
}
footer > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 1520px;
  margin: auto;
  padding: 12px var(--edge);
}
footer span {
  font-size: 14px;
}
@media (max-width: 840px) {
  .part {
    display: block;
  }
  .part > :last-child {
    margin-top: 24px;
  }
  nav {
    margin: 18px 0 24px;
  }
  nav button {
    font-size: 14px;
  }
  .row {
    font-size: 14px;
  }
  h1 {
    font-size: 18px;
  }
  footer button {
    padding: 10px 13px;
  }
  footer span {
    font-size: 12px;
  }
}
@media (max-width: 365px) {
  footer span {
    display: none;
  }
}
</style>
