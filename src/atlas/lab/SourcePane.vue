<script setup lang="ts">
import { computed, shallowRef } from 'vue'
const props = defineProps<{ code: string; editable: boolean }>()
const emit = defineEmits<{ change: [text: string]; run: [] }>()
const paint = shallowRef<HTMLPreElement>()
const editing = shallowRef(false)
const source = computed(() => {
  const s = props.code
  if (s.length > 8000) return [{ text: s, kind: '' }]
  const grammar =
    /(\/\/[^\n]*|'[^'\n]*'|"[^"\n]*"|\b(?:const|new|let|if|else|import|from|return|async|function|try|catch|await|true|false)\b|\b\d+\b|\b(?:axios|console|Mock|echarts|ref|computed|JSON)\b)/g
  return s.split(grammar).map((text, i) => ({
    text,
    kind:
      i % 2 === 0
        ? ''
        : text.startsWith('//')
          ? 'comment'
          : /^['"]/.test(text)
            ? 'string'
            : /^\d/.test(text)
              ? 'number'
              : /^(?:axios|console|Mock|echarts|ref|computed|JSON)$/.test(text)
                ? 'name'
                : 'keyword',
  }))
})
function sync(e: Event) {
  const input = e.currentTarget as HTMLTextAreaElement
  if (paint.value) paint.value.scrollTop = input.scrollTop
}
</script>
<template>
  <section>
    <header>
      {{ editable ? '可编辑代码' : '参数对应的示例代码' }}<span v-if="editable">Ctrl + Enter 运行</span>
    </header>
    <div class="editor" :class="{ editable, editing }">
      <pre
        ref="paint"
        :aria-hidden="editable"
        :tabindex="editable ? -1 : 0"
      ><code><span v-for="(part,i) in source" :key="i" :class="part.kind">{{part.text}}</span>{{'\n'}}</code></pre>
      <textarea
        v-if="editable"
        :value="code"
        @input="emit('change', ($event.target as HTMLTextAreaElement).value)"
        @scroll="sync"
        @compositionstart="editing = true"
        @compositionend="editing = false"
        @keydown.ctrl.enter.prevent="emit('run')"
        @keydown.meta.enter.prevent="emit('run')"
        spellcheck="false"
        autocorrect="off"
        autocapitalize="off"
        aria-label="JavaScript 代码"
        maxlength="32000"
      />
    </div>
  </section>
</template>
<style scoped>
section {
  min-width: 0;
  background: #101933;
  color: #e8ebff;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  color: #d6daf8;
  border-bottom: 1px solid #ffffff2e;
}
header span {
  font-size: 12px;
  color: #a9b7dc;
}
.editor {
  position: relative;
  height: clamp(350px, 53vh, 650px);
}
code {
  font: inherit;
}
pre,
textarea {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  resize: none;
  background: none;
  font:
    15px/1.8 Consolas,
    'Microsoft YaHei',
    monospace;
  white-space: pre-wrap;
  word-break: break-all;
  overflow-wrap: break-word;
  overflow: auto;
  tab-size: 2;
  padding: 19px;
  margin: 0;
  scrollbar-gutter: stable;
  scrollbar-color: #495680 #101933;
}
.editable pre {
  pointer-events: none;
}
textarea {
  color: transparent;
  caret-color: #fff;
}
textarea::selection {
  color: white;
  background: #4056b0;
}
textarea:focus-visible {
  outline-offset: -3px;
}
.editing textarea {
  color: white;
  background: #101933;
}
.comment {
  color: #a1b5ce;
}
.string {
  color: #9af2ce;
}
.number {
  color: #ffc286;
}
.keyword {
  color: #d5adff;
}
.name {
  color: #88ccff;
}
@media (max-width: 850px) {
  .editor {
    height: 240px;
  }
  pre,
  textarea {
    padding: 12px;
  }
}
@media (forced-colors: active) {
  .editable pre {
    visibility: hidden;
  }
  textarea {
    color: CanvasText;
  }
}
</style>
