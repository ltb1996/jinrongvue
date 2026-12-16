<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { names, products } from '../atlas/course'
import Mast from '../atlas/Mast.vue'
const id = computed(() => Number(route.params.id))
const route = useRoute(),
  speed = shallowRef(1),
  failed = shallowRef(false),
  video = shallowRef<HTMLVideoElement>()
const product = computed(() => products[id.value - 1])
const paragraphs = computed(() => product.value.description.split(/(?=[1-9]\.\s)/))
const article = shallowRef<HTMLDialogElement>()
const tips = [
  '修改消息后，组件的哪些位置会同步更新？',
  '哪些数组操作会修改原数组？',
  '一组数值怎样对应到横轴的七个分类？',
  '怎样设置随机年龄的上下限？',
  '两种 GET 写法传入了什么参数？',
]
watch(id, () => {
  failed.value = false
})
function changeSpeed() {
  if (video.value) video.value.playbackRate = speed.value
}
</script>
<template>
  <main>
    <Mast />
    <div class="theatre">
      <div class="screen">
        <video
          :key="id"
          ref="video"
          controls
          playsinline
          preload="metadata"
          :src="product.videourl"
          @error="failed = true"
          @loadedmetadata="changeSpeed"
          :aria-label="names[id - 1] + '教学视频'"
        />
        <div class="controls row">
          <label
            >播放速度
            <select v-model="speed" @change="changeSpeed">
              <option v-for="s in [0.75, 1, 1.25, 1.5, 2]" :key="s" :value="s">{{ s }}×</option>
            </select></label
          >
          <a :href="product.videourl" target="_blank" rel="noopener">打开原视频 ↗</a>
        </div>
        <p v-if="failed" role="alert">视频加载失败。请检查网络或浏览器格式支持，也可打开课文。</p>
      </div>
      <aside>
        <p>视频课程　{{ id }} / 5</p>
        <h1>{{ names[id - 1] }}</h1>
        <p class="tip">{{ tips[id - 1] }}</p>
        <nav aria-label="课程目录">
          <RouterLink v-for="(n, i) in names" :key="n" :to="'/teachvue/' + (i + 1)"
            ><span>0{{ i + 1 }}</span
            >{{ n }} <b v-if="i === id - 1">当前课</b></RouterLink
          >
        </nav>
        <div class="rail">
          <button class="read" @click="article?.showModal()">课文与资料</button>
          <RouterLink :to="'/lab/' + id" class="cta">本课实验</RouterLink>
        </div>
        <RouterLink class="rim" :to="id === 5 ? '/basicoperate' : '/teachvue/' + (id + 1)"
          >{{ id === 5 ? '进入技术实操' : '下一课 · ' + names[id] }} →</RouterLink
        >
      </aside>
    </div>
    <dialog ref="article" aria-label="课程阅读">
      <button class="rim" @click="article?.close()">关闭 ×</button>
      <article class="wrap">
        <div>
          <h1 class="lead">{{ names[id - 1] }}</h1>
          <p>{{ tips[id - 1] }}</p>
          <div class="row">
            <a class="link" :href="product.studySrc" target="_blank" rel="noopener noreferrer"
              >在线学习 ↗</a
            ><RouterLink :to="'/lab/' + id" class="cta">本课实验</RouterLink>
          </div>
        </div>
        <div class="prose">
          <p v-for="(line, i) in paragraphs" :key="i">{{ line }}</p>
          <div class="row">
            <RouterLink class="link" to="/knowledge">返回关系图</RouterLink
            ><RouterLink class="rim" :to="id === 5 ? '/basicoperate' : '/teachvue/' + (id + 1)">{{
              id === 5 ? '进入技术实操' : '下一课'
            }}</RouterLink>
          </div>
        </div>
      </article>
    </dialog>
  </main>
</template>
<style scoped>
main {
  background: #10142c;
  color: white;
  min-height: 100svh;
}
.theatre {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(245px, 23vw, 380px);
  max-width: 1750px;
  margin: auto;
  gap: 4.5vw;
  padding: 3vw var(--edge) 2vw;
}
video {
  width: 100%;
  aspect-ratio: 16/9;
  max-height: 66vh;
  background: #060716;
}
.controls {
  justify-content: space-between;
  margin-top: 12px;
  color: #d4d6fa;
  font-size: 14px;
}
select {
  background: #232947;
  border: 0;
  padding: 6px;
}
aside {
  align-self: center;
}
aside p {
  color: #bcbfe6;
  font-size: 15px;
}
nav {
  margin: 18px 0 36px;
}
nav a {
  display: flex;
  align-items: center;
  gap: 1.5vw;
  font-size: clamp(18px, 1.6vw, 28px);
  height: clamp(55px, 7.4vh, 90px);
  border-bottom: 1px solid #ffffff26;
}
span,
b {
  font-size: 14px;
}
b {
  margin-left: auto;
}
nav a:hover,
nav .router-link-active {
  color: var(--mint);
  padding-left: 8px;
  transition: padding 0.33s;
}
article.wrap {
  background: white;
  color: var(--ink);
  display: grid;
  max-width: none;
  grid-template-columns: minmax(250px, 25vw) minmax(0, 43em);
  gap: 6vw;
  justify-content: center;
}
article > div:first-child p {
  margin-top: 20px;
  color: var(--quiet);
}
article .row {
  margin-top: 32px;
}
.prose {
  font-size: 18px;
}
@media (max-width: 800px) {
  .theatre,
  article.wrap {
    display: flex;
    flex-direction: column;
    padding-top: 24px;
    gap: 24px;
  }
  aside {
    width: 100%;
    padding-bottom: 18px;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0 18px;
    margin: 4px 0 18px;
  }
  nav a {
    font-size: 15px;
    height: 42px;
  }
  nav b {
    display: none;
  }
  nav .router-link-active {
    padding: 0;
    border-color: currentColor;
  }
  .prose {
    font-size: 16px;
  }
}
h1 {
  font-size: clamp(30px, 3vw, 60px);
  margin: 5px 0;
}
.theatre {
  padding-block: clamp(16px, 3vh, 44px);
  align-items: center;
  min-height: calc(100svh - 80px);
}
nav {
  margin: 12px 0 22px;
}
nav a {
  height: clamp(42px, 6.4vh, 85px);
}
.rail {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
}
.read {
  border-bottom: 1px solid;
}
.rail .cta {
  background: var(--mint);
  color: #07244b;
}
dialog {
  max-width: min(980px, 94vw);
}
dialog .wrap {
  padding: 24px 0;
  gap: 30px;
}
@media (max-width: 800px) {
  .theatre {
    min-height: auto;
    align-items: stretch;
    gap: 16px;
    padding-block: 16px;
  }
  aside p:first-child {
    display: inline;
  }
  aside h1 {
    display: inline;
    font-size: 22px;
    margin-left: 12px;
  }
  .tip {
    margin-block: 6px;
  }
  nav {
    gap: 0 16px;
    margin: 4px 0 12px;
  }
  aside {
    padding: 0;
  }
  .rail {
    display: inline-flex;
    margin: 0 12px 0 0;
  }
  aside a.rim,
  .cta {
    padding-inline: 10px;
  }
  video {
    max-height: 40svh;
  }
}
@media (max-height: 690px) and (min-width: 801px) {
  .theatre {
    padding-block: 12px;
  }
  nav a {
    height: 40px;
  }
  nav {
    margin-block: 6px 12px;
  }
}
</style>
