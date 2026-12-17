<script setup lang="ts">
import { computed, ref } from 'vue'
import { names, products } from '../course'
import Plate from '../Plate.vue'
import { useLesson, notes } from './lessons'
const props = defineProps<{ id: number }>()
const index = props.id - 1
const { s, controls, perform, pending, pick, reset } = useLesson(props.id)
const page = ref(0)
const product = products[index]
const pages = computed(() => [product.description, notes[index][s.value.topic]])
</script>
<template>
  <article>
    <header class="row">
      <h2>{{ names[index] }}</h2>
      <span>{{ page + 1 }} / 2</span><button class="rim" @click="$emit('close')">关闭 ×</button>
    </header>
    <div class="reader">
      <section>
        <p class="prose">{{ pages[page] }}</p>
        <div class="row">
          <button class="rim" @click="page = 1 - page">{{ page ? '← 返回导读' : '查看原理 →' }}</button>
          <a class="link" :href="product.studySrc" target="_blank" rel="noopener noreferrer"
            >在线学习 ↗</a
          >
        </div>
      </section>
      <Plate :id="id" :s="s" :pending="pending" @act="perform" @day="pick($event + 10)" />
    </div>
    <div class="row">
      <button class="rim" :disabled="pending" @click="perform(true)">{{ controls.other }}</button>
      <button class="link" @click="reset">重置</button
      ><span aria-live="polite">{{ controls.readout }}</span>
    </div>
    <footer class="row">
      <RouterLink class="link" to="/knowledge">返回关系图</RouterLink>
      <RouterLink :to="'/lab/' + id" class="cta">本课实验</RouterLink>
      <RouterLink class="link" :to="id === 5 ? '/basicoperate' : '/teachvue/' + (id + 1)"
        >{{ id === 5 ? '进入技术实操' : '下一课' }} →</RouterLink
      >
    </footer>
  </article>
</template>
<style scoped>
article {
  display: grid;
  gap: 20px;
  min-width: 0;
  color: var(--ink);
}
h2 {
  margin: 0 auto 0 0;
}
.reader {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 18px;
}
.prose {
  margin: 0 0 14px;
}
.row {
  flex-wrap: wrap;
  gap: 12px;
  overflow-wrap: anywhere;
}
footer {
  border-top: 1px solid #d8deea;
  padding-top: 15px;
  justify-content: space-between;
}
@media (max-width: 800px) {
  .reader {
    grid-template-columns: minmax(0, 1fr);
  }
  .plate {
    min-height: 180px;
  }
  article,
  .reader,
  .row {
    gap: 10px;
  }
  .prose,
  .row {
    font-size: 14px;
    line-height: 1.6;
  }
  .rim,
  .cta {
    font-size: 14px;
    padding: 6px 10px;
    min-height: 34px;
  }
}
</style>
