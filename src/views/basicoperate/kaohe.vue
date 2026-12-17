<script setup lang="ts">
import GradeRing from '../../atlas/GradeRing.vue'
import { shallowRef } from 'vue'
const correct = shallowRef(25)
</script>
<template>
  <div class="wrap">
    <section>
      <GradeRing :correct="correct" :rules="correct === 25" />
      <article>
        <h1 class="lead">考核说明</h1>
        <h2>试卷答题　{{ correct * 2 }} / 50</h2>
        <p>五门实验各五题。答题分占 50%，每道题 50 ÷ 25 = 2 分，按正确题数计分。</p>
        <h2>实验流程　50 / 50</h2>
        <p>
          课程说明按 50 × 已做步骤数 ÷ 总步骤数计分，占 50%。当前演示沿用原系统的固定 50
          分，未统计步骤，空卷也有 50 分。
        </p>
        <label
          >试算答对 {{ correct }} 题的总分 <input type="range" min="0" max="25" v-model.number="correct"
        /></label>
        <p class="sub">
          试算不会改变作答。在第五门实验的习题页查看五科总分。刷新或离开实验后，作答会清空。
        </p>
        <div class="row">
          <RouterLink class="cta" to="/basicoperate/shoppage">进入实验目录</RouterLink
          ><RouterLink class="rim" to="/basicoperate">返回</RouterLink>
        </div>
      </article>
    </section>
  </div>
</template>
<style scoped>
section {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 7vw;
  max-width: 1180px;
  align-items: center;
  margin: auto;
}
h2 {
  margin: 30px 0 10px;
  color: var(--blue);
  font-size: 22px;
}
h2 + h2,
h2:nth-of-type(2) {
  color: var(--mint);
}
p {
  line-height: 1.85;
}
label {
  margin-top: 28px;
  display: block;
  font-weight: bold;
}
input {
  width: 100%;
  display: block;
  margin: 15px 0;
  accent-color: var(--blue);
}
.row {
  margin-top: 24px;
}
@media (max-width: 760px) {
  section {
    display: block;
  }
  .ring {
    max-width: 170px;
    margin-bottom: 26px;
  }
}
.wrap {
  padding-block: clamp(16px, 3svh, 42px);
}
@media (max-width: 760px) {
  .ring {
    max-width: clamp(98px, 16svh, 150px);
    margin-bottom: 8px;
  }
  h2 {
    font-size: 19px;
    margin: 12px 0 5px;
  }
  p {
    line-height: 1.62;
  }
  label {
    margin-top: 12px;
  }
  .row {
    margin-top: 10px;
  }
  input {
    margin: 8px 0;
  }
}
</style>
