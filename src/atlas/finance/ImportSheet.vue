<script setup lang="ts">
import { onMounted, onBeforeUnmount, shallowRef } from 'vue'
import { headers, type Snapshot } from './schema'
import Parser from './sheet.worker?worker'
const emit = defineEmits<{ close: []; apply: [snapshot: Snapshot] }>()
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
    error.value = '一次请选择一份工作簿。'
  }
}
async function read(file: File) {
  stop()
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
      if (data.error) return fail(data.error)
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
    <p v-if="busy" role="status">
      正在核对日期、字段和数值… <button class="link" @click="stop">中止</button>
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}　现有数据未更改。</p>
    <template v-if="ready"
      ><p role="status">
        {{ ready.file }} / {{ ready.sheet }} · {{ ready.rows.length }} 行通过核验，尚未应用。
      </p>
      <div tabindex="0" class="sample">
        <table>
          <thead>
            <tr>
              <th>源行</th>
              <th v-for="key in headers" :key="key">{{ key }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in ready.rows.slice(0, 6)" :key="r.line">
              <td>{{ r.line }}</td>
              <td v-for="(v, i) in r.raw" :key="i">{{ v }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="sub">
        预览前六行。流量取前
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
              '1 数量',
              '2 数量',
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
  border: 2px dashed #91a8ec;
  background: #f4f7ff;
  color: #233cab;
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
  background: #e3eafe;
  color: #15369e;
}
p {
  margin: 16px 0;
}
.error {
  background: #fff2ec;
  color: #aa231b;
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
</style>
