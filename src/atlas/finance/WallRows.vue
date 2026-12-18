<script setup lang="ts">
import { computed, shallowRef, ref, watch, onBeforeUnmount } from 'vue'
import { delta } from './decimal'
import type { Panel } from './data'
const props = defineProps<{ panel: Panel; cycle: boolean; hold: boolean }>()
defineEmits<{ select: [index: number] }>()
const first = shallowRef(0),
  paused = ref(false)
function mismatch(i: number) {
  if (props.panel.id !== 'balances') return false
  const [end, start, net] = props.panel.points[i].values
  return delta(end, start) !== delta(net, 0)
}
const short = matchMedia('(min-width: 881px) and (max-height: 540px)')
const compressed = shallowRef(short.matches)
const count = computed(() => {
  if (compressed.value) return 2
  return props.panel.id === 'cash' ? 3 : 4
})
const rows = computed(() =>
  Array.from(
    { length: Math.min(props.panel.points.length, count.value) },
    (_, i) => (first.value + i) % props.panel.points.length,
  ),
)
const compact = (v: number) => (String(v).length <= 11 ? String(v) : '≈' + v.toExponential(3))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const inactive = shallowRef(document.hidden || reduced.matches)
function sync() {
  inactive.value = document.hidden || reduced.matches
  compressed.value = short.matches
}
document.addEventListener('visibilitychange', sync)
reduced.addEventListener('change', sync)
short.addEventListener('change', sync)
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', sync)
  reduced.removeEventListener('change', sync)
  short.removeEventListener('change', sync)
})
watch(
  () => props.panel,
  () => (first.value = 0),
  { flush: 'sync' },
)
function advance(step: number) {
  const n = props.panel.points.length
  if (n > count.value) first.value = (first.value + step + n) % n
}
watch(
  () => props.cycle && !props.hold && !paused.value && !inactive.value,
  (play, _, cleanup) => {
    if (!play) return
    const timer = setInterval(() => advance(1), props.panel.id === 'cash' ? 4600 : 3900)
    cleanup(() => clearInterval(timer))
  },
  { immediate: true },
)
</script>
<template>
  <div
    class="ticker"
    :class="{ sheet: panel.excel, cash: panel.id === 'cash' }"
    :style="{ '--rows': count }"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
    @focusin="paused = true"
    @focusout="paused = false"
    @wheel.prevent="advance($event.deltaY > 0 ? 1 : -1)"
    @keydown.down.prevent="advance(1)"
    @keydown.up.prevent="advance(-1)"
  >
    <TransitionGroup name="slide">
      <button
        v-for="i in rows"
        :key="panel.points[i].line"
        @click="$emit('select', i)"
        :data-line="panel.points[i].line"
      >
        <b
          :class="{ warn: mismatch(i) }"
          :title="mismatch(i) ? '给定净增加额与期末减期初不符，点击核对原始记录' : undefined"
          >{{ panel.points[i].line }}{{ mismatch(i) ? ' *' : '' }}</b
        >
        <span
          ><span v-for="(c, k) in panel.columns" :key="c"
            >{{
              panel.excel && panel.id === 'cash'
                ? ['经营现金', '购买商品等', '税费', '现金流入小计'][k]
                : c
            }}
            <strong :title="String(panel.points[i].values[k])">{{
              compact(panel.points[i].values[k])
            }}</strong
            ><template v-if="panel.id === 'cash' && k === 2">　{{ panel.points[i].key }}</template></span
          ></span
        >
      </button>
    </TransitionGroup>
  </div>
</template>
<style scoped>
.ticker {
  height: 100%;
  overflow: hidden;
  position: relative;
  padding-inline: 1%;
  container-type: size;
}
button {
  height: calc(100% / var(--rows));
  width: 100%;
  display: grid;
  grid-template-columns: 9% 1fr;
  align-items: center;
  text-align: left;
  font-size: min(3.1cqw, calc(29cqh / var(--rows)), 17px);
  line-height: 1.26;
  border-bottom: 1px dashed #559bc57a;
  color: #d0e1ef;
}
.cash button {
  font-size: min(2.95cqw, calc(20cqh / var(--rows)), 17px);
}
.sheet button {
  font-size: min(2.85cqw, calc(20cqh / var(--rows)), 17px);
  grid-template-columns: 12% 1fr;
}
.sheet.cash button {
  font-size: min(2.7cqw, calc(16cqh / var(--rows)), 17px);
}
button > span > span {
  white-space: nowrap;
}
button:hover,
button:focus-visible {
  background: #356f973d;
  outline-offset: -2px;
}
.warn {
  color: #ffd395;
}
b {
  font-weight: 500;
  color: #9fc4e3;
  font-size: 1.05em;
}
button > span {
  display: flex;
  flex-wrap: wrap;
  column-gap: 2%;
  align-items: center;
}
strong {
  color: #96defd;
  font-size: 1.09em;
  font-weight: 600;
}
span:nth-child(even) > strong {
  color: #ffcc81;
}
.slide-move,
.slide-enter-active {
  transition:
    transform 0.64s cubic-bezier(0.2, 0.7, 0.28, 1),
    opacity 0.6s;
}
.slide-leave-active {
  position: absolute;
  top: 0;
  transition:
    transform 0.5s,
    opacity 0.5s;
}
.slide-enter-from {
  transform: translateY(100%);
  opacity: 0;
}
.slide-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}
</style>
