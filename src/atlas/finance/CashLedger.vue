<script setup lang="ts">
import { onMounted, onBeforeUnmount, shallowRef, watch, computed } from 'vue'
import type { Panel } from './data'
const props = defineProps<{ panel: Panel; cycle: boolean }>()
const index = defineModel<number>({ required: true })
const inside = shallowRef(false),
  manual = shallowRef(false)
const current = computed(() => props.panel.points[index.value])
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const quiet = shallowRef(reduce.matches)
function preference() {
  quiet.value = reduce.matches
}
const rolling = computed(
  () => props.cycle && !quiet.value && !manual.value && props.panel.points.length > 1,
)
let timer = 0
watch(
  () => props.panel,
  () => {
    manual.value = false
  },
  { flush: 'sync' },
)
function move(delta: number) {
  const n = props.panel.points.length
  index.value = (index.value + delta + n) % n
}
onMounted(() => {
  reduce.addEventListener('change', preference)
  timer = window.setInterval(() => {
    if (!document.hidden && !document.querySelector('dialog[open]') && rolling.value && !inside.value)
      move(1)
  }, 4000)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  reduce.removeEventListener('change', preference)
})
</script>
<template>
  <div
    @pointerenter="inside = true"
    @pointerleave="inside = false"
    @focusin="inside = true"
    @focusout="inside = false"
  >
    <div class="row">
      <span
        >{{ panel.excel ? '源行' : '序号' }} {{ current.line }}　{{
          panel.id === 'cash' ? current.key : ''
        }}</span
      >
      <button @click="move(-1)" aria-label="上一条">‹</button
      ><button v-if="cycle && !quiet" @click="manual = !manual">{{ manual ? '继续' : '暂停' }}</button
      ><button @click="move(1)" aria-label="下一条">›</button>
    </div>
    <dl :key="index">
      <div v-for="(c, i) in panel.columns" :key="c">
        <dt>{{ c }}</dt>
        <dd>{{ current.values[i] }}</dd>
      </div>
    </dl>
  </div>
</template>
<style scoped>
.row {
  gap: 4px;
  color: var(--quiet);
  font-size: 14px;
}
span {
  margin-right: auto;
}
button {
  min-width: 36px;
  height: 36px;
  color: var(--blue);
}
button:hover {
  background: var(--fog);
}
dl {
  margin: 4px 0;
  animation: move 0.42s ease-out;
}
dl > div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 9px 0;
  border-top: 1px solid var(--line);
  flex-wrap: wrap;
}
dt {
  font-size: 14px;
  color: var(--quiet);
}
dd {
  margin: 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}
@keyframes move {
  from {
    transform: translateY(9px);
    opacity: 0.3;
  }
}
</style>
