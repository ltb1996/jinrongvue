<script setup lang="ts">
import { computed, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Mast from '../atlas/Mast.vue'
import Plate from '../atlas/ChapterPlate.vue'
import { chapters } from '../atlas/chapters'
const route = useRoute(),
  router = useRouter()
const page = shallowRef(0),
  zoom = shallowRef(false)
const index = computed(() => Math.max(0, ['1', '2', '3', '4'].indexOf(String(route.query.chapter))))
const item = computed(() => chapters[index.value])
const current = computed(() => item.value.pages[page.value])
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
  page.value = 0
  zoom.value = false
  router.replace({ query: { chapter: i + 1 } })
}
function read() {
  page.value = 0
  reader.value?.showModal()
}
function turn(delta: number) {
  const n = 2 * index.value + page.value + delta
  if (n < 0 || n >= 8) return
  if (Math.floor(n / 2) !== index.value) go(Math.floor(n / 2))
  page.value = n % 2
}
</script>
<template>
  <main class="story" :class="['scene' + index, { zoom }]">
    <Transition name="shift"
      ><div
        class="expedition"
        :key="item.photo"
        :style="{ backgroundImage: 'url(./polar/' + item.photo + '.webp)' }"
      ></div
    ></Transition>
    <Mast />
    <div class="stage">
      <section aria-live="polite">
        <div :key="index" class="copy">
          <p class="number">0{{ index + 1 }}　 /　{{ item.name }}</p>
          <h1>{{ item.title[0] }}<br />{{ item.title[1] }}</h1>
          <p class="intro">{{ item.intro }}</p>
        </div>
        <div class="row">
          <button class="cta" @click="read">阅读全文 ＋</button>
          <RouterLink class="rim" to="/knowledge">探索五项技术</RouterLink>
        </div>
      </section>
      <button class="loupe" @click="zoom = !zoom" :aria-pressed="zoom">
        <i aria-hidden="true">{{ zoom ? '−' : '＋' }}</i
        >{{ item.place }}　{{ zoom ? '还原' : '近观' }}
      </button>
    </div>
    <nav
      @keydown.left.prevent="go(index - 1)"
      @keydown.right.prevent="go(index + 1)"
      class="chapters"
      aria-label="项目章节"
    >
      <button v-for="(c, i) in chapters" @click="go(i)" :aria-pressed="index === i">
        <b>0{{ i + 1 }}</b
        >{{ c.name }}
      </button>
    </nav>
    <dialog
      ref="reader"
      aria-labelledby="chapter"
      @keydown.left.prevent="turn(-1)"
      @keydown.right.prevent="turn(1)"
    >
      <div class="row ends">
        <h2 id="chapter">{{ item.name }}　{{ page + 1 }} / 2</h2>
        <button class="rim" @click="reader?.close()">关闭 ×</button>
      </div>
      <div class="spread">
        <article>
          <h3>{{ current[0] }}</h3>
          <p>{{ current[1] }}</p>
          <p class="task">{{ current[2] }}</p>
        </article>
        <Plate :page="index * 2 + page" />
      </div>
      <div class="row ends">
        <button class="rim" :disabled="index + page === 0" @click="turn(-1)">← 上一页</button>
        <a class="sub" href="./polar/credits.txt" target="_blank" rel="noopener">摄影署名</a>
        <button class="cta" v-if="index * 2 + page < 7" @click="turn(1)">
          {{ page ? '下一章' : '下一页' }} →
        </button>
        <RouterLink v-else class="cta" to="/knowledge">核心技术 ↗</RouterLink>
      </div>
    </dialog>
  </main>
</template>
<style scoped>
.story {
  isolation: isolate;
  min-height: 100svh;
  display: grid;
  grid-template-rows: auto 1fr auto;
  color: #f6faf9;
  position: relative;
  background: #0c2430;
  overflow: clip;
}
.expedition,
.story:after {
  position: absolute;
  inset: 0;
  z-index: -2;
  content: '';
}
.expedition {
  background-size: cover;
  background-position: 50% 54%;
  transition: transform 1.6s cubic-bezier(0.23, 0.7, 0.18, 1);
  transform-origin: 72% 52%;
}
.scene1 .expedition {
  background-position: center 67%;
}
.scene2 .expedition {
  background-position: center 57%;
  transform-origin: 64% 68%;
}
.scene3 .expedition {
  background-position: center 22%;
}
.zoom .expedition {
  transform: scale(1.65);
}
.story:after {
  z-index: -1;
  background:
    linear-gradient(90deg, #071b27dc, #0b243462 51%, transparent 78%),
    linear-gradient(#081e2c80, transparent 26%, transparent 62%, #041724d9);
}
.shift-enter-active,
.shift-leave-active {
  transition:
    opacity 0.86s,
    transform 1.25s cubic-bezier(0.16, 0.72, 0.3, 1);
}
.shift-enter-from {
  opacity: 0;
  transform: scale(1.19) translateY(4%);
}
.shift-leave-to {
  opacity: 0;
  transform: scale(1.08) translateY(-3%);
}
.stage {
  display: flex;
  justify-content: space-between;
  padding: 3vh var(--edge);
  align-items: center;
}
section {
  max-width: min(48vw, 850px);
}
.number {
  letter-spacing: 0.16em;
  font-size: 15px;
  color: #daefec;
}
.copy {
  animation: rise 0.68s ease-out;
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
}
h1 {
  font:
    500 clamp(42px, 4.85vw, 106px) / 1.27 'Songti SC',
    SimSun,
    serif;
  margin: 3vh 0;
  letter-spacing: 0.02em;
}
.intro {
  font-size: clamp(16px, 1.23vw, 23px);
  line-height: 1.93;
  max-width: 24em;
  color: #e2ecee;
}
section .row {
  margin-top: 4vh;
}
section :is(.cta, .rim) {
  border-radius: 40px;
  padding: 13px 24px;
}
section .cta {
  background: #f4fbf9;
  color: #0d3941;
}
.loupe {
  align-self: flex-end;
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 14px;
  letter-spacing: 0.12em;
  text-shadow: 0 2px 4px #092431;
  margin-bottom: 18px;
}
.loupe i {
  font-style: normal;
  font-size: 23px;
  border: 1px solid #fffd;
  width: 40px;
  line-height: 38px;
  border-radius: 50%;
}
.chapters {
  margin: 0 var(--edge) 4vh;
  display: flex;
  gap: 1.6vw;
}
.chapters button {
  flex: 1;
  border-top: 1px solid #ffffff63;
  padding: 20px 0;
  text-align: left;
  color: #d2dee6;
  position: relative;
  letter-spacing: 0.07em;
}
.chapters button:before {
  content: '';
  position: absolute;
  inset: -1px 0 auto;
  background: white;
  height: 2px;
  transform-origin: left;
  transform: scaleX(0);
  transition: transform 0.55s;
}
.chapters button[aria-pressed='true']:before,
.chapters button:hover:before {
  transform: scaleX(1);
}
.chapters button[aria-pressed='true'] {
  color: white;
}
b {
  margin-right: 1.3em;
  font: italic 20px Georgia;
}
dialog {
  max-width: min(94vw, 1000px);
  --blue: #175950;
  color: #122c34;
  border-radius: 6px;
}
.ends {
  justify-content: space-between;
}
.spread {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.14fr);
  gap: 6%;
  margin: 4vh 0;
  line-height: 1.95;
}
h3 {
  font-size: clamp(20px, 2vw, 34px);
  margin-bottom: 1em;
}
.task {
  color: #17685d;
  margin-top: 1.3em;
  font-weight: 600;
}
@media (max-width: 800px) {
  .stage {
    flex-direction: column-reverse;
    justify-content: center;
    align-items: start;
    gap: 3vh;
    padding-block: 2vh;
  }
  .story:after {
    background: linear-gradient(#091e3099, transparent 25%, #071b27b9 45%, #091d2afc);
  }
  .expedition {
    bottom: 28%;
    background-position: 62% 63%;
  }
  section {
    max-width: none;
  }
  .loupe {
    margin: 11vh 0 0;
    font-size: 12px;
  }
  h1 {
    font-size: clamp(29px, 6.4vw, 48px);
    margin: 1.5vh 0;
  }
  .intro {
    font-size: 15px;
    line-height: 1.72;
    max-width: 34em;
  }
  section .row {
    margin-top: 2.5vh;
  }
  section :is(.cta, .rim) {
    padding: 8px 15px;
  }
  .chapters {
    margin-bottom: 1vh;
  }
  .chapters button {
    font-size: 13px;
    padding: 10px 0;
  }
  .chapters b {
    display: block;
  }
  .spread {
    grid-template-columns: minmax(0, 1fr);
    gap: 13px;
    margin: 15px 0;
    font-size: 14px;
    line-height: 1.69;
  }
  h2 {
    font-size: 18px;
  }
  h3,
  .task {
    margin: 5px 0;
  }
  dialog {
    padding: 15px;
    max-height: 96dvh;
  }
  .ends .rim,
  .ends .cta {
    padding: 6px 10px;
    min-height: 36px;
  }
}
</style>
