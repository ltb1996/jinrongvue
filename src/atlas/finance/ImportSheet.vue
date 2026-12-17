<script setup lang="ts">
import { defineAsyncComponent, onMounted, onBeforeUnmount, shallowRef } from 'vue'
import { headers, type Snapshot } from './schema'
import Parser from './sheet.worker?worker'
defineProps<{ exploring: boolean }>()
const SheetTrace = defineAsyncComponent(() => import('../spider/SheetTrace.vue'))
const issue = shallowRef<{ line: number; field: string }>()
const emit = defineEmits<{ close: []; apply: [snapshot: Snapshot] }>()
const phase = shallowRef(0),
  preview = shallowRef(0)
const flow = ['读取首表', '检查表头', '校验各行', '等待应用']
const modal = shallowRef<HTMLDialogElement>(),
  busy = shallowRef(false),
  error = shallowRef(''),
  ready = shallowRef<Snapshot>()
let worker: Worker | undefined,
  version = 0,
  timer = 0
onMounted(() => modal.value?.showModal())
function stop() {
  version++
  worker?.terminate()
  worker = undefined
  busy.value = false
  clearTimeout(timer)
}
onBeforeUnmount(stop)
function fileChanged(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) read(input.files[0])
  input.value = ''
}
function drop(event: DragEvent) {
  if (event.dataTransfer?.files.length === 1) read(event.dataTransfer.files[0])
  else {
    stop()
    ready.value = undefined
    issue.value = undefined
    error.value = '一次请选择一份工作簿。'
  }
}
async function read(file: File) {
  stop()
  issue.value = undefined
  phase.value = preview.value = 0
  error.value = ''
  ready.value = undefined
  const n = version
  if (!/\.xlsx?$/i.test(file.name) || !file.size || file.size > 5 * 1024 * 1024) {
    error.value = '需要非空的 .xls 或 .xlsx 文件，最大 5 MB。'
    return
  }
  busy.value = true
  function fail(message: string) {
    if (n !== version) return
    stop()
    error.value = message
  }
  try {
    const data = await file.arrayBuffer()
    if (n !== version) return
    worker = new Parser()
    worker.onerror = () => fail('解析器无法读取文件。请检查工作簿。')
    worker.onmessage = ({ data }) => {
      if (n !== version) return
      if (data.phase) {
        phase.value = data.phase
        return
      }
      if (data.error) {
        issue.value = data.issue
        return fail(data.error)
      }
      phase.value = 3
      ready.value = { file: file.name, sheet: data.sheet, rows: data.rows }
      stop()
    }
    timer = window.setTimeout(() => fail('解析超时，请缩小表格后重试。'), 12000)
    worker.postMessage(data, [data])
  } catch {
    fail('读取失败，请重新选择文件。')
  }
}
async function template() {
  const XLSX = await import('xlsx')
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([[...headers]]), '数据')
  XLSX.writeFile(book, 'USY-导入模板.xlsx')
}
</script>
<template>
  <dialog ref="modal" @close="emit('close')" aria-labelledby="uploadTitle">
    <header class="row">
      <h2 id="uploadTitle">核验工作簿</h2>
      <button class="rim" @click="modal?.close()">取消</button>
    </header>
    <p>仅读取第一张工作表。文件在本机处理，刷新后清空。最多 5 MB、10000 行数据和 100 列。</p>
    <button class="link" @click="template">下载空白模板 ↓</button>
    <label @dragover.prevent @drop.prevent="drop"
      >拖入工作簿，或选择文件<input type="file" accept=".xlsx,.xls" @change="fileChanged"
    /></label>
    <div v-if="busy || ready || error" class="flow">
      <span
        v-for="(text, i) in flow"
        :class="{ done: i < phase, here: i === phase, errorAt: i === phase && error }"
        >{{ text }}</span
      >
    </div>
    <p v-if="busy" role="status">
      正在核对日期、字段和数值… <button class="link" @click="stop">中止</button>
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}　现有数据未更改。</p>
    <SheetTrace v-if="exploring && (ready || issue)" :row="ready?.rows[preview]" :issue="issue" />
    <template v-if="ready"
      ><p role="status">
        {{ ready.file }} / {{ ready.sheet }} · {{ ready.rows.length }} 行通过核验，尚未应用。
      </p>
      <div class="row pager">
        <button class="link" aria-label="上一条预览" :disabled="preview === 0" @click="preview--">
          ←
        </button>
        预览源行 {{ ready.rows[preview].line }}
        <button
          class="link"
          aria-label="下一条预览"
          :disabled="preview + 1 >= Math.min(ready.rows.length, 6)"
          @click="preview++"
        >
          →
        </button>
      </div>
      <div tabindex="0" class="sample">
        <table>
          <thead>
            <tr>
              <th>表头</th>
              <th>原值</th>
              <th>目标面板</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(key, i) in headers" :key="key">
              <td>{{ key }}</td>
              <td>{{ ready.rows[preview].raw[i] }}</td>
              <td>{{ i === 0 ? '流量、经营' : i < 3 ? '流量' : i < 6 ? '余额' : '经营' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="sub">
        可翻阅前六行。流量取前
        {{ Math.min(ready.rows.length, 6) }} 条，两张现金表取全部记录。其他五个面板继续使用模拟数据。
      </p>
      <button class="cta" @click="emit('apply', ready)">应用到三个面板</button></template
    >
    <details>
      <summary>查看字段与校验规则</summary>
      <p>
        首行按大小写匹配，字段不可重复。createtime 使用 Excel
        日期或年-月-日，其他字段为数值。请先将公式转为值，整行空白会跳过。数据按原顺序展示，不调整币种、精度或净增加额。
      </p>
      <ol>
        <li v-for="(k, i) in headers" :key="k">
          {{ k }}　{{
            [
              '日期',
              '序列 A',
              '序列 B',
              '期末余额',
              '期初余额',
              '净增加额',
              '与经营有关的现金',
              '购买商品等现金',
              '税费',
              '经营活动现金流入小计',
            ][i]
          }}
        </li>
      </ol>
    </details>
  </dialog>
</template>
<style scoped>
dialog {
  overflow-wrap: anywhere;
  max-width: min(800px, 94vw);
}
header {
  justify-content: space-between;
}
label {
  display: grid;
  gap: 16px;
  padding: 28px;
  margin: 18px 0;
  border: 2px dashed #5f899a;
  background: #0b131a;
  color: #a3eaff;
  cursor: pointer;
}
input {
  max-width: 100%;
  width: 100%;
  font-size: 14px;
}
input::file-selector-button {
  padding: 9px 12px;
  border: none;
  background: #24455b;
  color: #dcecf5;
}
p {
  margin: 16px 0;
}
.error {
  background: #3c1e24;
  color: #ffa99b;
  padding: 18px;
}
.sample {
  overflow: auto;
}
table {
  font-size: 14px;
  border-collapse: collapse;
  text-align: right;
}
td,
th {
  padding: 9px;
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}
th {
  background: var(--fog);
}
details {
  margin-top: 24px;
}
summary {
  cursor: pointer;
  color: var(--blue);
}
.flow {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;
  color: #a9bbc9;
  font-size: 13px;
}
.flow span {
  border-top: 3px solid #394c5a;
  padding-top: 6px;
}
.flow .done {
  color: #8be0c8;
  border-color: #59bda1;
}
.flow .here {
  border-color: #81cfe7;
  color: #a3eaff;
}
.flow .errorAt {
  color: #ff9586;
  border-color: #ff9586;
}
.pager {
  margin-bottom: 8px;
}
.pager button {
  width: 40px;
}
.sample table {
  table-layout: fixed;
  width: 100%;
  font-size: 13px;
  text-align: left;
}
.sample td,
.sample th {
  white-space: normal;
  overflow-wrap: anywhere;
  padding: 5px;
}
.sample th:first-child {
  width: 35%;
}
@media (max-width: 520px) {
  .sample table,
  .flow {
    font-size: 11px;
  }
  label {
    padding: 12px;
    gap: 9px;
  }
  h2 {
    font-size: 19px;
  }
}
</style>
