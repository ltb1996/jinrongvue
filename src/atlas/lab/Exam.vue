<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { labContent, labQuestions } from '../practice'
import GradeRing from '../GradeRing.vue'
import { names } from '../course'
const props = defineProps<{ id: number; answers: Record<number, number>[]; locked: boolean }>()
const emit = defineEmits<{ choose: [question: number, value: number]; submit: []; reset: [] }>()
const index = shallowRef(0)
const paper = computed(() => labContent[props.id - 1].title)
const questions = computed(() => labQuestions[paper.value])
const local = computed(() => props.answers[props.id - 1])
const marks = computed(() =>
  labContent.map(
    ({ title }, i) =>
      labQuestions[title].filter((q) => props.answers[i][q.id] === q.correctAnswer).length,
  ),
)
const total = computed(() => marks.value.reduce((n, v) => n + v, 0))
const modal = shallowRef<HTMLDialogElement>()
const letters = 'ABCD'
function download() {
  const list = questions.value.map((q) => ({
    题目: q.title,
    选项A: q.options[0],
    选项B: q.options[1],
    选项C: q.options[2],
    选项D: q.options[3],
    当前同学所选选项是: letters[local.value[q.id]] ?? '未作答',
    正确答案: letters[q.correctAnswer],
  }))
  const json = JSON.stringify([{ 实验名称: paper.value, 习题: list }], null, 2)
  const a = document.createElement('a')
  const uri = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.href = uri
  a.download = paper.value + '习题.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(uri), 1000)
}
</script>
<template>
  <div class="exam">
    <aside>
      <h2>技术习题</h2>
      <p class="sub">本课已答 {{ Object.keys(local).length }} / 5</p>
      <div class="rail">
        <button
          v-for="(q, j) in questions"
          :key="q.id"
          :aria-current="index === j ? 'step' : undefined"
          :aria-label="'第 ' + (j + 1) + ' 题' + (local[q.id] != null ? ' 已答' : '')"
          :class="{ done: local[q.id] != null }"
          @click="index = j"
        >
          {{ j + 1 }}
        </button>
      </div>
      <p role="status">
        {{
          locked ? '五科已提交。可回到各课核对答案。' : '第 5 课提交与查分。离开实验或刷新会清空作答。'
        }}
      </p>
      <div class="row" v-if="id === 5">
        <button class="cta" v-if="!locked" @click="emit('submit')">提交全部</button>
        <button class="rim" @click="modal?.showModal()">查看得分</button>
      </div>
      <button v-if="locked" class="rim" @click="emit('reset')">重新作答本课</button>
      <p class="sub" v-if="locked">仅清空本课答案，并解锁五科。</p>
      <button class="link" @click="download">导出本课习题 ↓</button>
      <p class="sub">JSON 含当前选择与正确答案。</p>
    </aside>
    <section>
      <fieldset v-for="(q, j) in questions" v-show="j === index" :key="paper + q.id" :disabled="locked">
        <legend>
          <b>{{ q.id }}</b> {{ q.title }}
        </legend>
        <label
          v-for="(opt, i) in q.options"
          :key="i"
          :class="{
            picked: local[q.id] === i,
            correct: locked && q.correctAnswer === i,
            miss: locked && local[q.id] === i && q.correctAnswer !== i,
          }"
        >
          <input
            type="radio"
            :name="paper + q.id"
            :checked="local[q.id] === i"
            @change="emit('choose', q.id, i)"
          />
          <span>{{ letters[i] }}</span
          >{{ opt }}</label
        >
        <p v-if="locked">
          {{ local[q.id] == null ? '未作答' : local[q.id] === q.correctAnswer ? '正确' : '回答有误' }} ·
          正确选项 {{ letters[q.correctAnswer] }}
        </p>
      </fieldset>
      <div class="row pager">
        <button class="link" :disabled="!index" @click="index--">← 上一题</button>
        <span>{{ index + 1 }} / 5</span
        ><button class="link" :disabled="index === 4" @click="index++">下一题 →</button>
      </div>
    </section>
  </div>
  <dialog ref="modal" aria-labelledby="scoretitle">
    <header class="row">
      <h2 id="scoretitle">五科得分</h2>
      <button class="rim" @click="modal?.close()">关闭 ×</button>
    </header>
    <div class="split">
      <GradeRing :correct="total" />
      <div>
        <p v-for="(n, i) in marks" :key="i">
          {{ names[i] }} <b>{{ n }} / 5 题</b>
        </p>
      </div>
    </div>
    <p>答题 {{ total * 2 }} 分 ＋ 流程固定 50 分</p>
    <p class="sub">
      {{ new Date().toLocaleDateString() }} · {{ locked ? '已提交' : '提交前试算' }} ·
      本地练习，不上报成绩。
    </p>
  </dialog>
</template>
<style scoped>
.exam {
  display: grid;
  grid-template-columns: minmax(235px, 24%) 1fr;
  gap: 7%;
  position: relative;
}
aside {
  position: sticky;
  top: 24px;
  max-height: calc(100dvh - 125px);
  overflow: auto;
  padding: 4px;
  align-self: start;
}
aside > button,
aside > .row {
  margin-top: 20px;
}
.sub {
  margin-top: 6px;
}
.rail {
  display: flex;
  gap: 4px;
  margin: 14px 0 24px;
}
i {
  height: 6px;
  background: var(--line);
  flex: 1;
}
.done {
  background: var(--blue);
}
fieldset {
  border: 0;
  min-width: 0;
  padding: 2px 0 22px;
  margin-bottom: 22px;
}
legend {
  font-size: 19px;
  font-weight: bold;
  line-height: 1.6;
  padding: 0 0 10px;
  overflow-wrap: anywhere;
}
legend b {
  display: inline-grid;
  place-items: center;
  background:#325e73;
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  margin-right: 6px;
}
label {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 6px 0;
  padding: 13px 16px;
  background:var(--panel);
  border: 1px solid transparent;
  overflow-wrap: anywhere;
  transition: background 0.2s;
}
label:hover,
label.picked {
  background: #173342;
  border-color: #8b9edb;
}
label.correct {
  background: #104634;
  border-color: #00735b;
}
label.miss {
  background: #4b222c;
  border-color: #b73338;
}
input {
  accent-color: var(--blue);
  width: 17px;
  height: 17px;
  flex: none;
}
header,
.split p {
  justify-content: space-between;
}
.split {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 7%;
  margin: 26px 0;
}
.split p {
  display: flex;
  line-height: 2.35;
  border-bottom: 1px solid var(--line);
}
@media (max-width: 780px) {
  .exam {
    display: block;
  }
  aside {
    position: static;
    max-height: none;
    margin-bottom: 32px;
  }
  .split {
    display: block;
  }
  .ring {
    max-width: 170px;
    margin-bottom: 20px;
  }
  label {
    gap: 7px;
    padding: 11px 8px;
  }
}
.rail button {
  flex: 1;
  min-height: 38px;
  border: 1px solid var(--line);
  border-radius: 8px;
}
.rail .done {
  background: #20473e;
  color: #d3fff4;
}
.rail [aria-current] {
  background:var(--blue);
  color:#092421;
}
.pager {
  justify-content: space-between;
}
.pager button {
  padding-block: 7px;
}
fieldset {
  margin: 0;
  padding-bottom: 6px;
}
aside {
  position: static;
  overflow: visible;
  max-height: none;
}
.exam {
  grid-template-columns: minmax(270px, 30%) 1fr;
}
@media (max-width: 780px) {
  .exam {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  aside {
    width: 100%;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px 12px;
    padding: 0;
    margin: 0;
  }
  aside h2 {
    font-size: 18px;
  }
  aside > button,
  aside > .row,
  .sub {
    font-size: 14px;
    margin: 0;
  }
  aside > .row button,
  aside .rim {
    min-height: 35px;
    padding: 5px 10px;
  }
  .rail {
    margin: 3px 0;
    width: 100%;
  }
  aside p[role] {
    font-size: 14px;
  }
  label {
    padding: 8px 10px;
    margin: 4px 0;
  }
  legend {
    font-size: 17px;
    padding: 2px 0 5px;
  }
}
@media (max-height: 760px) and (max-width: 780px) {
  aside h2 {
    font-size: 16px;
  }
  aside {
    gap: 3px 8px;
  }
  label {
    padding-block: 6px;
  }
  legend {
    line-height: 1.4;
  }
  .exam {
    gap: 6px;
  }
}
</style>
