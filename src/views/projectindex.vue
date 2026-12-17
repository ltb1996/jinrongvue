<script setup lang="ts">
import { computed, watch, shallowRef, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSequence } from '../atlas/exhibition'
import { lesson } from '../atlas/folio'
import Mast from '../atlas/Mast.vue'
import Plate from '../atlas/ChapterPlate.vue'
import { chapters } from '../atlas/chapters'
const route = useRoute(),
  router = useRouter()
const demoChapter = shallowRef<number>()
const page = shallowRef(0),
  options = shallowRef([false, false, false, false])
const index = computed(
  () => demoChapter.value ?? Math.max(0, ['1', '2', '3', '4'].indexOf(String(route.query.chapter))),
)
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
  if (route.query.show === '1') {
    demoChapter.value = i
    return
  }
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

const mode = computed(() => lesson(index.value, options.value[index.value]))
const canvas = shallowRef<HTMLCanvasElement>(),
  flat = shallowRef(false)
let engine: ReturnType<typeof import('../atlas/space/folds').folds> | undefined
function flip() {
  const next = options.value.slice()
  next[index.value] = !next[index.value]
  options.value = next
}
useSequence(6000, (n) => {
  if (n % 2 === 0) flip()
  else demoChapter.value = (index.value + 1) % chapters.length
})
function loss() {
  flat.value = true
  engine?.destroy()
  engine = undefined
}
onMounted(async () => {
  try {
    const { folds } = await import('../atlas/space/folds')
    if (canvas.value) {
      engine = folds(canvas.value, loss)
      engine.change(mode.value)
    }
  } catch {
    loss()
  }
})
watch(mode, (m) => engine?.change(m))
onBeforeUnmount(() => engine?.destroy())
</script>
<template>
  <main class="story academy" :class="'scene' + index">
    <Mast />
    <div class="stage">
      <section>
        <div class="copy" :key="index">
          <p class="number">0{{ index + 1 }}　/　{{ item.name }}</p>
          <h1>{{ item.title[0] }}<br />{{ item.title[1] }}</h1>
          <p class="intro">{{ item.intro }}</p>
        </div>
        <div class="interact">
          <div class="stat" aria-live="polite" aria-atomic="true">
            <p>{{ mode.labels[0] }}</p>
            <strong :key="mode.labels[1]">{{ mode.labels[1] }}</strong>
            <span>{{ mode.labels[2] }}</span>
          </div>
          <button @click="flip"><i aria-hidden="true">↻</i>{{ mode.labels[3] }}</button>
        </div>
        <div class="more">
          <button @click="read">阅读全文 ＋</button>
          <RouterLink to="/knowledge">探索五项技术</RouterLink>
        </div>
      </section>
      <figure>
        <canvas v-if="!flat" ref="canvas" :aria-label="mode.labels.join('，')" role="img" />
        <svg v-else class="plan" viewBox="0 0 480 400" role="img" :aria-label="mode.labels.join('，')">
          <g v-if="index === 0">
            <rect
              v-for="j in mode.balance"
              x="235"
              y="15"
              width="12"
              height="66"
              fill="#e7ded3"
              :transform="'rotate(' + (j * 360) / mode.balance + ' 240 200)'"
            />
            <rect
              v-for="j in mode.added"
              x="234"
              y="105"
              width="12"
              height="54"
              fill="#e84216"
              :transform="'rotate(' + (j * 360) / mode.added + ' 240 200)'"
            />
          </g>
          <g v-if="index === 1" v-for="(v, j) in mode.zoom">
            <rect
              v-for="k in 100"
              :x="64 + j * 192"
              :y="370 - 3.4 * k"
              width="160"
              height="2.8"
              :fill="k <= Math.round(v) ? '#e84216' : '#ccc7bd'"
            />
          </g>
          <g v-if="index === 2" v-for="(v, j) in mode.connected">
            <rect
              v-for="k in 7"
              :x="23 + 112 * (j % 4) + k"
              :y="42 + 176 * Math.floor(j / 4) - k * 2"
              width="89"
              height="140"
              :fill="v ? '#e84216' : '#5f5b57'"
              stroke="#f4f1e8"
            />
            <text
              :x="72 + 112 * (j % 4)"
              :y="104 + 176 * Math.floor(j / 4)"
              fill="white"
              text-anchor="middle"
            >
              {{ mode.names[j] }}
            </text>
          </g>
          <g v-if="index === 3" v-for="(v, j) in mode.values">
            <rect :x="12 + j * 78" y="22" height="2" width="64" fill="#ccc7bd" />
            <rect
              :x="12 + j * 78"
              :y="372 - (350 * v) / mode.scale"
              width="64"
              :height="(350 * v) / mode.scale"
              :fill="j === 5 ? '#e84216' : '#e7ded3'"
            />
          </g>
        </svg>
        <figcaption>
          <span
            v-for="(key, k) in mode.legend"
            :class="{
              red: index === 2 ? mode.connected[k] : index === 3 ? k === 5 : index === 1 || k === 0,
            }"
            >{{ key }}</span
          >
        </figcaption>
      </figure>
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
  --tint: #ff865e;
  --ink: #f6f1eb;
  --blue: var(--tint);
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100svh;
  color: var(--ink);
  background: radial-gradient(ellipse at 73% 43%, #292320 0%, #121315 45%, #0b0e10 83%);
}
.stage {
  display: grid;
  grid-template-columns: 41% 59%;
  align-items: center;
  padding: 1.5svh var(--edge);
  gap: 0;
}
section {
  position: relative;
  z-index: 1;
}
.number {
  font-size: 14px;
  letter-spacing: 0.12em;
  color: #e4b69f;
  display: flex;
  align-items: center;
}
.number:before {
  content: '';
  width: 0.65em;
  height: 0.65em;
  background: #f24a1a;
  border-radius: 50%;
  margin-right: 0.9em;
}
.copy,
.stat strong {
  animation: rise 0.59s cubic-bezier(0.18, 0.76, 0.19, 1);
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}
h1 {
  font:
    700 min(5.34vw, 9svh, 107px) / 1.12 'Microsoft YaHei',
    'PingFang SC',
    sans-serif;
  margin: 2.6svh 0;
  letter-spacing: -0.075em;
}
h1 {
  letter-spacing: -0.052em;
}
.intro {
  color: #c6c1bc;
  font-size: clamp(15px, 1.19vw, 23px);
  line-height: 1.86;
  max-width: 26em;
}
.interact {
  margin-top: 3svh;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  max-width: min(36vw, 540px);
  border-top: 1px solid #faf0dc36;
  padding-top: 2.2svh;
}
.stat {
  color: #c6bbb1;
  font-size: clamp(12px, 0.94vw, 16px);
}
.stat strong {
  display: block;
  color: var(--ink);
  font:
    520 clamp(28px, min(3.25vw, 6vh), 70px) / 1.28 'Segoe UI',
    sans-serif;
  letter-spacing: -0.046em;
  margin: 0.25rem 0;
}
.scene1 .stat strong {
  font-size: clamp(18px, 1.7vw, 35px);
}
.scene3 .stat strong {
  font-size: clamp(23px, 2.35vw, 43px);
}
.interact button {
  display: flex;
  align-items: center;
  flex: none;
  gap: 0.58em;
  padding: 0.8em 1.28em;
  background: #f8dfc8;
  color: #24180e;
  font-size: clamp(14px, 1vw, 20px);
  border-radius: 99px;
}
.interact button i {
  font: 24px/1 Arial;
  transition: transform 0.6s ease;
}
.interact button:hover {
  background: #ff916c;
}
.interact button:hover i {
  transform: rotate(205deg);
}
.more {
  display: flex;
  gap: 1.8em;
  font-size: 14px;
  margin-top: 3svh;
}
.more a,
.more button {
  padding: 7px 0;
  text-underline-offset: 0.42em;
  text-decoration: underline;
  text-decoration-color: #6d685d84;
}
.more a:after {
  content: ' ↗';
}
.more a:hover,
.more button:hover {
  color: var(--tint);
}
figure {
  position: relative;
  isolation: isolate;
  align-self: stretch;
  min-height: 300px;
  display: flex;
  justify-content: center;
}
figure:before {
  content: '';
  position: absolute;
  inset: 84% 16% 6%;
  background: radial-gradient(ellipse, #5e331939, transparent 68%);
  filter: blur(9px);
  z-index: -1;
}
figure canvas,
.plan {
  position: absolute;
  inset: 0;
  width: 100%;
  height: calc(100% - 38px);
  touch-action: pan-y;
}
figcaption {
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  align-self: flex-end;
  gap: 0.8vw;
  min-width: 58%;
  font-size: clamp(12px, 1.03vw, 19px);
  line-height: 36px;
  color: #d8d1c8;
}
figcaption span {
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 0.54em;
}
figcaption span:before {
  content: '';
  width: 0.65em;
  height: 0.65em;
  background: #a7a091;
}
figcaption .red:before {
  background: #ed4114;
}
.scene2 figcaption span:not(.red):before {
  background: #8f8d89;
}
.chapters {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin: 0 var(--edge) 1.3svh;
  border-top: 1px solid #faf0dc36;
}
.chapters button {
  position: relative;
  min-height: 9svh;
  text-align: left;
  letter-spacing: 0.11em;
  color: #bbb5af;
}
.chapters b {
  font:
    14px Consolas,
    monospace;
  margin-right: 1.35em;
}
.chapters button:after {
  content: '';
  position: absolute;
  inset: -1px 0 auto 0;
  background: var(--tint);
  height: 3px;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.6s cubic-bezier(0.17, 0.9, 0.22, 1);
}
.chapters button[aria-pressed='true'] {
  font-weight: 700;
  color: var(--ink);
}
.chapters button[aria-pressed='true'] b,
.chapters button:hover {
  color: var(--tint);
}
.chapters button[aria-pressed='true']:after {
  transform: scaleX(1);
}
dialog {
  max-width: min(94vw, 1000px);
  --blue: #ff9674;
  color: #e4eef0;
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
  color: #ff9979;
  margin-top: 1.3em;
  font-weight: 600;
}

@media (max-width: 1050px) {
  .interact {
    display: grid;
    justify-content: initial;
  }
  .interact button {
    justify-self: start;
  }
  figcaption {
    flex-wrap: wrap;
    max-width: 100%;
    gap: 0 12px;
    line-height: 22px;
  }
}
@media (max-width: 880px) and (orientation: portrait), (max-width: 740px) {
  .stage {
    display: flex;
    flex-direction: column-reverse;
    padding-block: 1svh;
    gap: 1.6svh;
    align-items: stretch;
  }
  section {
    width: 100%;
    margin: auto;
    max-width: 620px;
  }
  figure {
    flex: 1;
    min-height: 21svh;
  }
  figure:before {
    bottom: 10%;
  }
  figcaption {
    line-height: 19px;
    min-width: 0;
    gap: 1.6vw;
    font-size: 12px;
  }
  .scene2 figcaption span:before,
  .scene3 figcaption span:before {
    display: none;
  }
  figcaption .red {
    color: var(--tint);
  }
  .scene2 figcaption .red {
    font-weight: 700;
    text-decoration: underline;
  }
  figure canvas,
  .plan {
    height: calc(100% - 22px);
  }
  .number {
    display: none;
  }
  h1 {
    font-size: clamp(23px, 6.4vw, 43px);
    margin: 0 0 1svh;
    line-height: 1.2;
  }
  h1 br {
    display: none;
  }
  .intro {
    max-width: none;
    font-size: clamp(14px, 2.15vw, 17px);
    line-height: 1.65;
  }
  .interact {
    display: flex;
    margin-top: 1.55svh;
    padding-top: 1.6svh;
    max-width: none;
  }
  .interact button {
    font-size: 13px;
    padding: 0.8em 0.92em;
  }
  .interact button i {
    font-size: 20px;
  }
  .stat strong {
    font-size: 26px;
    margin: 0;
  }
  .scene1 .stat strong {
    font-size: clamp(15px, 4.4vw, 23px);
  }
  .scene3 .stat strong {
    font-size: 20px;
  }
  .more {
    margin-top: 0.7svh;
    font-size: 13px;
  }
  .chapters {
    margin-bottom: 0;
  }
  .chapters button {
    font-size: 13px;
    letter-spacing: 0.02em;
    padding: 6px 0;
    min-height: 7svh;
    text-align: center;
  }
  .chapters b {
    display: block;
    font-size: 12px;
    margin: 0;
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
