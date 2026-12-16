<script setup lang="ts">
import { nextTick, computed, shallowRef, onMounted } from 'vue'
import type { Panel } from './data'
import type { Snapshot } from './schema'
import { headers } from './schema'
import Plot from './Plot.vue'
import Comparison from './Comparison.vue'
const props = defineProps<{ panel: Panel; position: number; snapshot: Snapshot | null }>()
const emit = defineEmits<{ close: []; trace: [panel: Panel, index: number] }>()
const modal = shallowRef<HTMLDialogElement>(),
  index = shallowRef(props.position)
const current = computed(() => props.panel.points[index.value])
const raw = computed(() => (props.panel.excel ? props.snapshot?.rows[index.value] : undefined))
const plotted = !['cash', 'balances'].includes(props.panel.id)
const showChart = shallowRef(plotted)
const offset = computed(() => Math.floor(index.value / 50) * 50)
const visible = computed(() => props.panel.points.slice(offset.value, offset.value + 50))
const table = shallowRef<HTMLDivElement>()
function move(n: number) {
  index.value = Math.min(Math.max(0, n), props.panel.points.length - 1)
  nextTick(() => {
    const area = table.value,
      row = area?.querySelector<HTMLElement>('tr.selected')
    if (!area || !row) return
    const pos = row.getBoundingClientRect(),
      box = area.getBoundingClientRect()
    if (pos.top < box.top + 42 || pos.bottom > box.bottom) area.scrollTop += pos.top - box.top - 50
  })
}
onMounted(() => {
  modal.value?.showModal()
  move(index.value)
})
</script>
<template>
  <dialog ref="modal" @close="emit('close')" aria-labelledby="viewTitle">
    <header class="row">
      <h2 id="viewTitle">{{ panel.title }}</h2>
      <button class="rim" @click="modal?.close()">关闭 ×</button>
    </header>
    <p class="sub">
      {{ panel.excel ? '首表' : '模拟接口' }} · {{ panel.source }}　/　{{ panel.unit }}　/　{{
        panel.points.length
      }}
      条
    </p>
    <p>{{ panel.detail }}</p>
    <div class="row tools">
      <button class="link" @click="emit('trace', panel, index)">蜘蛛追踪此条</button>
      <button v-if="plotted" class="link" @click="showChart = !showChart">
        {{ showChart ? '只看表格' : '图表与表格' }}
      </button>
      <button class="rim" :disabled="!index" @click="move(index - 1)">上一条</button>
      <label
        >定位第
        <input
          type="number"
          min="1"
          :max="panel.points.length"
          :value="index + 1"
          @change="move(Math.trunc(Number(($event.target as HTMLInputElement).value) || 1) - 1)"
        />
        条</label
      >
      <button class="rim" :disabled="index === panel.points.length - 1" @click="move(index + 1)">
        下一条
      </button>
    </div>
    <div class="compare" :class="{ pair: showChart }">
      <div v-if="showChart" :class="{ night: panel.id === 'traffic' }">
        <Plot terminal :panel="panel" :selected="index" @select="move" />
      </div>
      <section>
        <div class="focus" aria-live="polite">
          {{ current.key }}　{{ panel.columns.map((n, i) => n + ' ' + current.values[i]).join('　') }}
        </div>
        <div ref="table" class="scroll" tabindex="0">
          <table>
            <thead>
              <tr>
                <th>{{ panel.excel ? '源行' : '记录' }}</th>
                <th v-if="panel.id !== 'balances'">{{ panel.dimension }}</th>
                <th v-for="c in panel.columns" :key="c">{{ c }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(r, i) in visible"
                :key="r.line"
                @click="move(i + offset)"
                :class="{ selected: r.line === current.line }"
              >
                <td>
                  <button :aria-label="'定位记录 ' + r.line" @click="move(i + offset)">
                    {{ r.line }}
                  </button>
                </td>
                <td v-if="panel.id !== 'balances'">{{ r.key }}</td>
                <td v-for="(v, j) in r.values" :key="j">{{ v }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="panel.points.length > 50" class="row">
          <button class="link" :disabled="!offset" @click="move(offset - 50)">上页</button
          >{{ offset + 1 }} – {{ offset + visible.length
          }}<button
            class="link"
            :disabled="offset + 50 >= panel.points.length"
            @click="move(offset + 50)"
          >
            下页
          </button>
        </p>
      </section>
    </div>
    <Comparison v-if="panel.points.length > 1" :position="index" :panel="panel" />
    <details v-if="raw">
      <summary>核对第 {{ raw.line }} 行原始单元格</summary>
      <dl>
        <div v-for="(key, i) in headers" :key="key">
          <dt>{{ key }}</dt>
          <dd>{{ raw.raw[i] }}</dd>
        </div>
      </dl>
    </details>
  </dialog>
</template>
<style scoped>
dialog {
  --ink:#f3f1ef;
  --quiet:#bbb9bc;
  --line:#38373c;
  --blue:#ff9297;
  --fog:#151419;
  background:#141316;
  border:1px solid #524448;
  color-scheme:dark;
  width: 1350px;
  max-width: 95vw;
  --plot: 348px;
  overflow-wrap: anywhere;
}
h2 {
  margin-right: auto;
  font-size: clamp(20px, 2.4vw, 36px);
}
.sub {
  margin: 14px 0 6px;
}
.tools {
  margin: 22px 0;
  font-size: 14px;
}
.tools .link {
  margin-right: auto;
}
input {
  padding: 7px 4px;
  width: 70px;
}
.compare {
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr);
}
.pair {
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
}
.night {
  background: #100f13;
  padding: 14px;
  align-self: start;
}
.focus {
  padding: 12px;
  background: #361b20;
  color: #ffc7c8;
}
.scroll {
  overflow: auto;
  max-height: 330px;
}
table {
  white-space: nowrap;
  width: 100%;
  border-collapse: collapse;
  text-align: right;
  font-size: 14px;
}
th,
td {
  border-bottom: 1px solid var(--line);
  padding: 7px;
}
th {
  position: sticky;
  top: 0;
  background: #242329;
  color: var(--quiet);
}
td button {
  color: var(--blue);
  min-width: 38px;
  min-height: 31px;
}
tbody tr {
  cursor: pointer;
}
tr.selected {
  background: #512229;
}
tr:hover {
  background: #353137;
}
summary {
  cursor: pointer;
  color: var(--blue);
  margin-top: 24px;
}
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 18px;
}
dt {
  font-size: 14px;
  color: var(--quiet);
}
dd {
  margin: 0;
}
@media (max-width: 980px) {
  .pair {
    grid-template-columns: minmax(0, 1fr);
  }
  dialog {
    padding: 16px;
    --plot: 270px;
  }
  .tools .link {
    width: 100%;
    text-align: left;
  }
  .rim {
    padding: 8px;
    font-size: 13px;
  }
  .row {
    gap: 6px;
  }
}
</style>
