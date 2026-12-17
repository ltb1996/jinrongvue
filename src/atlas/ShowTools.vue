<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useShow } from './exhibition'
const { playing, resume, leave } = useShow()
const full = shallowRef(!!document.fullscreenElement),
  fallback = shallowRef(false)
function sync() {
  full.value = !!document.fullscreenElement
}
document.addEventListener('fullscreenchange', sync)
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', sync))
async function toggle() {
  try {
    if (full.value) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    fallback.value = true
  }
}
</script>
<template>
  <div class="showTools">
    <button @click="toggle">{{ fallback ? '按 F11' : full ? '退出全屏' : '全屏' }}</button>
    <button v-if="playing" @click="leave" title="退出展示，进入普通教学">退出展示</button>
    <button v-else @click="resume" title="闲置 90 秒后自动回到展示起点">恢复演示</button>
    <button v-if="!playing" @click="leave" aria-label="退出展示" title="保留当前页面，停止自动演示">
      ×
    </button>
  </div>
</template>
<style scoped>
.showTools {
  display: flex;
  align-items: center;
  justify-content: end;
  gap: 1em;
  font-size: clamp(12px, 0.96vw, 30px);
  white-space: nowrap;
  color: #bfd2dc;
}
button {
  padding: 0.35em 0;
}
button:hover {
  color: white;
  text-decoration: underline;
}
@media (max-width: 740px) {
  .showTools {
    gap: 0.6em;
  }
}
</style>
