<script setup lang="ts">
import { computed, reactive, shallowRef, watchPostEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Mast from '../atlas/Mast.vue'
import Lesson from '../atlas/lab/Lesson.vue'
import Experiment from '../atlas/lab/Experiment.vue'
import Exam from '../atlas/lab/Exam.vue'
import { labContent } from '../atlas/practice'
const route = useRoute(),
  router = useRouter()
const steps = ['技术介绍', '技术理论', '技术实现', '技术习题']
const id = computed(() => Number(route.params.id))
const step = computed(() => Math.max(0, ['1', '2', '3', '4'].indexOf(String(route.query.step))))
const lab = computed(() => labContent[id.value - 1])
watchPostEffect(() => {
  if (route.name === 'lab') document.title = lab.value.title + ' · ' + steps[step.value] + ' · USY'
})
const series = shallowRef<number[]>()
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
  <main class="academy">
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
      <div class="page" tabindex="-1" :key="id">
        <Lesson
          :series="series"
          v-if="step < 2"
          :id="id"
          :intro="step === 0"
          @theory="go(1)"
          @series="series = $event"
        />
        <Experiment v-else-if="step === 2" :id="id" :series="series" />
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
  max-width: 1550px;
  padding-block: clamp(12px, 2vh, 28px);
}
h1 {
  margin-right: auto;
  font-size: clamp(19px, 1.8vw, 32px);
}
nav {
  display: flex;
  margin: 1vh 0 2vh;
  border-bottom: 1px solid var(--line);
}
nav button {
  padding: 10px 0;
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
.page {
  outline: none;
}
main {
  min-height: 100svh;
  display: flex;
  flex-direction: column;
}
.wrap {
  width: 100%;
}
footer {
  background:#0d1419;
  margin-top: auto;
  border-top: 1px solid var(--line);
  padding-bottom: env(safe-area-inset-bottom);
}
footer > div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 1550px;
  padding: 10px var(--edge);
  margin: auto;
}
footer span {
  font-size: 14px;
}
@media (max-height: 800px), (max-width: 880px) {
  .wrap {
    padding-block: 10px;
  }
  nav {
    margin: 6px 0 10px;
  }
  nav button {
    padding: 7px 0;
  }
  footer > div {
    padding-block: 6px;
  }
}
@media (max-width: 740px) {
  .row,
  nav button {
    font-size: 14px;
  }
  .row {
    gap: 6px;
  }
  h1 {
    font-size: 17px;
  }
  footer span {
    font-size: 12px;
  }
  footer button {
    padding: 8px 12px;
    min-height: 40px;
  }
}
@media (max-width: 370px) {
  footer span {
    display: none;
  }
}
@media (max-width: 740px) and (max-height: 790px) {
  .wrap {
    padding-block: 6px;
  }
  nav {
    margin: 3px 0 6px;
  }
  nav button {
    padding: 5px 0;
  }
}
</style>
