<script setup lang="ts">
import { ref, reactive, onMounted, onBeforeUnmount, watch, computed } from 'vue'
import { hunt, steps } from './hunt'
import { headers, type RecordRow } from '../finance/schema'
const props = defineProps<{ row?: RecordRow; issue?: { line: number; field: string } }>()
const group = ref(0)
const targets = ['流量', '余额', '经营']
const keys = computed(() =>
  props.issue
    ? ['第 ' + props.issue.line + ' 行', props.issue.field]
    : [
        [0, 1, 2],
        [3, 4, 5],
        [0, 6, 7, 8, 9],
      ][group.value].map((i) => headers[i]),
)
const panel = ref<HTMLElement>(),
  canvas = ref<HTMLCanvasElement>(),
  phase = ref(0),
  closed = ref(false)
const task = reactive({ revision: 0, speed: 1, skip: false, paused: false, zoom: 1 })
let rendering: ReturnType<typeof hunt> | undefined
function end() {
  closed.value = true
  rendering?.destroy()
  rendering = undefined
}
function start() {
  task.revision++
  task.paused = false
}
watch([() => props.row, () => props.issue, group], start)
watch(task, () => rendering?.wake(), { flush: 'post' })
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return end()
  try {
    rendering = hunt(canvas.value!, panel.value!, task, (n) => (phase.value = n), end)
  } catch {
    end()
  }
})
onBeforeUnmount(end)
</script>
<template>
  <section class="mapping" v-if="!closed" aria-label="首表校验回放">
    <div class="tools">
      <template v-if="row">
        <button v-for="(label, i) in targets" :aria-pressed="i === group" @click="group = i">
          {{ label }}
        </button>
      </template>
      <span>{{ issue ? '异常定位' : '核验回放 · ' + steps[phase] }}</span>
      <button v-if="!issue" @click="task.paused = !task.paused">
        {{ task.paused ? '继续' : '暂停' }}
      </button>
      <button @click="start">重播</button><button @click="end">收起</button>
    </div>
    <div class="mini" :class="{ halt: !!issue }" ref="panel">
      <div class="fields">
        <div v-for="(key, i) in keys">
          <span :data-hook="i">{{ key }}</span>
        </div>
      </div>
      <div class="dock"></div>
      <div class="resultPort">{{ issue ? '需修正' : targets[group] + ' · 预览' }}</div>
      <svg><path class="silk" v-for="key in keys" /></svg>
      <canvas ref="canvas" aria-hidden="true" />
      <span class="cargo" v-for="key in keys" aria-hidden="true">{{ key }}</span>
    </div>
  </section>
</template>
<style scoped>
.mapping {
  background: #101e29;
  color: #b6d2e2;
  border-radius: 6px;
  padding: 9px;
  font:
    13px/1.6 Consolas,
    monospace;
  margin: 8px 0;
}
.tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  border-bottom: 1px solid #3d515d;
  padding-bottom: 5px;
}
.tools span {
  margin-right: auto;
}
.tools button {
  padding: 2px 5px;
}
.tools button[aria-pressed='true'],
.tools button:hover {
  background: #90e2d5;
  color: #112331;
}
.mini {
  isolation: isolate;
  position: relative;
  display: grid;
  grid-template-columns: 32% 43% 25%;
  align-items: center;
  height: 170px;
}
.fields {
  text-align: right;
  line-height: 2.1;
}
.dock {
  justify-self: center;
  width: 1px;
}
.resultPort {
  color: #9de6d1;
  text-align: right;
}
.fields span,
.resultPort {
  position: relative;
  z-index: 2;
}
.halt .resultPort {
  color: #ffb58d;
}
canvas,
svg,
.cargo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.cargo,
.caught {
  background: #a3f1e1;
  color: #093e3f;
}
.halt .caught {
  background: #ffaf83;
  color: #301116;
}
.cargo {
  width: max-content;
  height: max-content;
  opacity: 0;
  inset: 0 auto auto 0;
}
.silk {
  fill: none;
  stroke: #bde0e1;
}
@media (max-width: 550px) {
  .mapping {
    font-size: 11px;
  }
  .tools {
    gap: 4px;
  }
  .mini {
    height: 145px;
  }
}
</style>
