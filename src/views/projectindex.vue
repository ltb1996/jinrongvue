<script setup lang="ts">
import { computed, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Mast from '../atlas/Mast.vue'
import Plate from '../atlas/Plate.vue'
import Folio from '../atlas/space/Folio.vue'
import { getDescription } from '../atlas/chapters'
const route = useRoute(),
  router = useRouter()
const chapters = ['项目简介', '项目目的', '项目背景', '技术原理']
const headings = [
  ['金融数据', '如何成图？'],
  ['从读懂图表', '到亲手实现'],
  ['数据在变，', '视图如何跟上？'],
  ['拆开一张', '交互图表'],
]
const abstracts = [
  '折线上的七个点，各占一张票面。从周一的 150 到周日的 260，看看它们怎样排成一张图。',
  '展开票面，编号代表星期，数字代表当天的值。实验里可以改写数据，再到金融面板核对放款和现金记录。',
  '票面在波动，数值没有变。要准确比较大小，先把它们放到同一条基线上。',
  '周日最高，周五最低。JavaScript 整理字段，Vue 保存状态，ECharts 按同一比例把数值换成高度。',
]
const index = computed(() => Math.max(0, ['1', '2', '3', '4'].indexOf(String(route.query.chapter))))
const item = computed(() => getDescription(String(index.value + 1)) || null)
const reader = shallowRef<HTMLDialogElement>()
let touchX = 0,
  touchY = 0
let tracking = false
function begin(e: TouchEvent) {
  tracking =
    !reader.value?.open &&
    e.touches.length === 1 &&
    (e.target === document.documentElement ||
      (e.target instanceof Element && !!e.target.closest('.stage')))
  if (!tracking) return
  touchX = e.touches[0].clientX
  touchY = e.touches[0].clientY
}
onMounted(() => {
  window.addEventListener('touchstart', begin, { passive: true })
  window.addEventListener('touchend', finish, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('touchstart', begin)
  window.removeEventListener('touchend', finish)
})
function finish(e: TouchEvent) {
  if (!tracking) return
  tracking = false
  const dx = e.changedTouches[0].clientX - touchX
  if (Math.abs(dx) > 55 && Math.abs(dx) > 1.5 * Math.abs(e.changedTouches[0].clientY - touchY))
    go(index.value + (dx < 0 ? 1 : -1))
}
function go(i: number) {
  if (i < 0 || i >= chapters.length) return
  reader.value?.close()
  router.replace({ query: { chapter: i + 1 } })
}
</script>
<template>
  <main class="story" :class="'scene' + index">
    <Mast />
    <div class="stage">
      <section aria-live="polite">
        <div class="copy" :key="index">
          <p class="eyeline">{{ chapters[index] }}</p>
          <h1>{{ headings[index][0] }}<br />{{ headings[index][1] }}</h1>
          <p class="intro">{{ abstracts[index] }}</p>
        </div>
        <div class="row">
          <button class="cta" @click="reader?.showModal()">阅读全文 ＋</button>
          <RouterLink class="rim" to="/knowledge">探索五项技术</RouterLink>
        </div>
      </section>
      <Folio :chapter="index + 1" class="object" />
    </div>
    <nav
      @keydown.left.prevent="go(index - 1)"
      @keydown.right.prevent="go(index + 1)"
      class="chapters"
      aria-label="项目章节"
    >
      <button v-for="(name, i) in chapters" :key="name" @click="go(i)" :aria-pressed="index === i">
        <b>0{{ i + 1 }}</b> {{ name }}
      </button>
    </nav>
    <dialog ref="reader" aria-labelledby="chapter">
      <template v-if="item">
        <div class="row">
          <h2 id="chapter">{{ chapters[index] }}</h2>
          <button class="rim" @click="reader?.close()">关闭 ×</button>
        </div>
        <p class="sub">原项目说明 · 实际成果使用模拟数据或本地导入，未接入实时银行服务。</p>
        <article class="prose">
          <p v-for="line in item.text.split('\n')" :key="line">{{ line.trim() }}</p>
        </article>
        <Plate :src="item.image" :alt="chapters[index] + '原配图'" />
        <div class="row">
          <button class="cta" v-if="index < 3" @click="go(index + 1)">
            下一章 · {{ chapters[index + 1] }}</button
          ><RouterLink v-else class="cta" to="/knowledge">前往技术详情</RouterLink
          ><RouterLink v-if="index === 3" class="link" to="/teachvue/5">学习请求层 · Axios</RouterLink>
        </div>
      </template>
    </dialog>
  </main>
</template>
<style scoped>
.story {
  --light: #3047d5;
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100svh;
  color: white;
  background: radial-gradient(ellipse at 77% 54%, var(--light), transparent 62%), #090e30;
  overflow: clip;
}
.story {
  transition: background-color 0.28s;
}
.scene1 {
  --light: #065578;
}
.scene2 {
  --light: #6338ab;
}
.scene3 {
  --light: #1956bb;
}
.stage {
  display: grid;
  grid-template-columns: 45% 55%;
  max-width: 1900px;
  width: 100%;
  padding: 0 var(--edge);
  margin: auto;
  min-height: 67svh;
}
section {
  align-self: center;
  padding: 25px 0;
  z-index: 1;
}
h1 {
  font-size: clamp(42px, 5.05vw, 108px);
  margin: 24px 0;
  font-weight: 600;
  line-height: 1.16;
  letter-spacing: -0.06em;
}
.eyeline {
  color: var(--mint);
  font-size: 17px;
  letter-spacing: 0.16em;
}
.intro {
  font-size: clamp(16px, 1.18vw, 23px);
  line-height: 1.95;
  max-width: 25em;
  color: #d3dbff;
}
.copy {
  animation: enter 0.66s cubic-bezier(0.22, 0.75, 0.23, 1);
}
@keyframes enter {
  from {
    clip-path: inset(0 0 100%);
    transform: translateY(12px);
  }
  to {
    clip-path: inset(0);
  }
}
section .row {
  margin-top: 38px;
}
section .cta {
  color: #101742;
  background: var(--mint);
}
.chapters {
  margin: 0 var(--edge) clamp(25px, 5vh, 70px);
  display: flex;
  gap: 1.5vw;
}
.chapters button {
  flex: 1;
  border-top: 1px solid #ffffff4f;
  padding: 21px 0;
  text-align: left;
  color: #c9d0fa;
  position: relative;
}
.chapters button:before {
  content: '';
  position: absolute;
  inset: -2px 0 auto;
  background: var(--mint);
  height: 3px;
  transform-origin: left;
  transform: scaleX(0);
  transition: transform 0.6s cubic-bezier(0.15, 0.75, 0.23, 1);
}
.chapters button[aria-pressed='true']:before,
.chapters button:hover:before {
  transform: scaleX(1);
}
.chapters button[aria-pressed='true'] {
  color: var(--mint);
}
b {
  margin-right: 1vw;
  font-size: 1.3em;
}
dialog {
  max-width: min(92vw, 800px);
}
dialog .row {
  justify-content: space-between;
}
dialog .row:last-child,
.prose,
.sub {
  margin: 20px 0;
}
@media (max-width: 800px) {
  .stage {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .object {
    order: -1;
    width: 100%;
    height: clamp(146px, 34svh, 375px);
  }
  section {
    padding: 5px 0 30px;
    width: 100%;
  }
  h1 {
    font-size: clamp(30px, 7.4vw, 44px);
    margin: 10px 0;
  }
  br {
    display: none;
  }
  .intro {
    font-size: 15px;
    max-width: 100%;
  }
  section .row {
    margin-top: 20px;
  }
  .chapters button {
    font-size: 14px;
    padding: 12px 0;
  }
  .chapters b {
    display: block;
  }
  .chapters {
    margin-bottom: 14px;
  }
}
@media (max-height: 710px) {
  .stage {
    min-height: 58svh;
  }
  .object {
    max-height: 60svh;
  }
  section {
    padding-block: 12px;
  }
  .chapters {
    margin-bottom: 6px;
  }
  section .row {
    margin-top: 14px;
  }
  h1 {
    margin: 12px 0;
  }
  .intro {
    line-height: 1.65;
  }
}
</style>
