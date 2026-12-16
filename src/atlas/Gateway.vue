<script setup lang="ts">
import { shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import Prelude from './space/Prelude.vue'
import Brand from './Brand.vue'
import Intaglio from './Intaglio.vue'
const props = defineProps<{ register?: boolean }>()
const route = useRoute()
const showInk = shallowRef(!props.register)
try {
  showInk.value = !props.register && (route.query.replay === '1' || !localStorage.getItem('usy-frost'))
} catch {}
function skip() {
  showInk.value = false
  try {
    localStorage.setItem('usy-frost', '1')
  } catch {}
}
const movie = shallowRef<HTMLDialogElement>()
const paused = shallowRef(false)
const open = shallowRef(false)
function show() {
  open.value = true
  movie.value?.showModal()
}
</script>
<template>
  <Prelude v-if="showInk" @skip="skip" />
  <main v-else class="gate">
    <section class="print">
      <Brand />
      <div class="caption">
        <h1>金融数据可视化</h1>
        <p>前端技术虚拟教学与实验平台</p>
      </div>
      <Intaglio :register="!!register" :stopped="paused || open" />
      <footer>
        <button @click="show"><span>▷</span> 校园影像</button
        ><button class="pause" @click="paused = !paused">{{ paused ? '继续动效' : '暂停动效' }}</button>
        <button v-if="!register" @click="showInk = true">重播开场</button>
      </footer>
    </section>
    <section class="sheet">
      <div class="desk">
        <h2>{{ register ? '用户注册' : '登录学习平台' }}</h2>
        <p class="sub">
          {{ register ? '仅演示注册校验，不会创建或保存账户。' : '课堂演示环境，请勿使用真实密码。' }}
        </p>
        <slot />
        <div class="divider">或</div>
        <RouterLink class="rim" to="/projectindex"
          >访客进入 <span aria-hidden="true">↗</span></RouterLink
        >
      </div>
    </section>
    <dialog aria-label="校园影像" ref="movie" @close="open = false">
      <button class="rim" @click="movie?.close()">关闭影像 ×</button
      ><video v-if="open" controls playsinline autoplay muted src="../assets/img/syxyjianyao.mp4" />
    </dialog>
  </main>
</template>
<style scoped>
.gate {
  display: grid;
  grid-template-columns: 57% 1fr;
  min-height: 100svh;
  background: #fff;
}
.print {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: clamp(26px, 4vw, 76px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  background:
    radial-gradient(ellipse at 70% 77%, #fafffa 0%, #e6edff 39%, transparent 67%),
    linear-gradient(135deg, #f0f4ff, #b0c4fc);
  color: #182984;
}
.print:before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -2;
  background: repeating-linear-gradient(90deg, #152ca00a 0 1px, transparent 1px 7.5vw);
}
canvas {
  position: absolute;
  z-index: -1;
  left: 0;
  top: 24%;
  width: 100%;
  height: 68%;
  mask-image: linear-gradient(transparent, #000 10%, #000 93%, transparent);
}
.caption {
  position: absolute;
  top: 14%;
  left: clamp(26px, 4vw, 76px);
}
h1 {
  font-size: clamp(32px, 3.65vw, 80px);
  font-weight: 680;
}
.caption p {
  letter-spacing: 0.1em;
  margin-top: 8px;
}
footer {
  width: 100%;
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}
footer button {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
}
footer span {
  border: 1px solid;
  border-radius: 50%;
  width: 34px;
  line-height: 32px;
}
footer button:hover {
  text-decoration: underline;
}
.sheet {
  display: grid;
  place-items: center;
  padding: 52px 8%;
}
.desk {
  width: min(100%, 376px);
}
h2 {
  font-weight: 650;
  font-size: 32px;
  margin-bottom: 12px;
}
:deep(form) {
  margin: 36px 0 16px;
}
:deep(label) {
  display: block;
  margin: 19px 0 8px;
  font-weight: 600;
  font-size: 15px;
}
:deep(input) {
  display: block;
  width: 100%;
  height: 50px;
  background: #f7f8fc;
  border: 1px solid #cfd5e7;
  border-radius: 7px;
  padding: 0 14px;
}
:deep(input:focus) {
  outline: 3px solid #d6dfff;
  border-color: var(--blue);
}
:deep(.cta),
.desk > .rim {
  width: 100%;
  height: 50px;
}
:deep(.cta) {
  margin-top: 28px;
}
:deep(.links) {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}
.divider {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--quiet);
  font-size: 13px;
  margin: 27px 0;
}
.divider:before,
.divider:after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--line);
}
dialog {
  width: 900px;
  background: #111837;
  color: white;
}
video {
  margin-top: 18px;
  max-height: 66vh;
  width: 100%;
}
@media (max-width: 800px) {
  .gate {
    display: block;
  }
  .print {
    height: clamp(180px, 25svh, 310px);
    padding: 20px;
  }
  .sheet {
    padding: 24px 7%;
  }
  canvas {
    left: 41%;
    width: 70%;
    height: 100%;
    top: 0;
    mask-image: linear-gradient(90deg, transparent, #000 25%);
  }
  .caption {
    position: static;
  }
  .caption p {
    font-size: 12px;
    letter-spacing: 0;
  }
  .caption h1 {
    font-size: clamp(21px, 5vw, 30px);
  }
  footer {
    font-size: 12px;
    gap: 15px;
    justify-content: flex-start;
  }
  footer span {
    width: 23px;
    line-height: 21px;
  }
  h2 {
    font-size: 24px;
  }
  :deep(form) {
    margin-top: 24px;
  }
  .divider {
    margin: 18px 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pause {
    display: none;
  }
}
@media (max-height: 820px) {
  .sheet {
    padding-block: 20px;
  }
  :deep(form) {
    margin-block: 18px 10px;
  }
  :deep(.cta) {
    margin-top: 18px;
  }
  .divider {
    margin-block: 14px;
  }
}
@media (max-width: 800px) and (max-height: 860px) {
  .print {
    height: clamp(130px, 20svh, 170px);
    padding: 12px 6%;
  }
  :deep(input),
  :deep(.cta),
  .desk > .rim {
    height: 44px;
  }
  :deep(label) {
    margin-block: 9px 3px;
  }
  .sheet {
    padding-block: 12px;
  }
  :deep(form) {
    margin-block: 8px;
  }
  .divider {
    margin-block: 10px;
  }
  .caption h1 {
    font-size: 21px;
  }
  h2 {
    margin-bottom: 4px;
  }
}
</style>
