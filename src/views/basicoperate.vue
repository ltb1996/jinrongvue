<script setup lang="ts">
import Mast from '../atlas/Mast.vue'
</script>
<template>
  <main class="academy">
    <Mast />
    <section v-if="$route.name === 'basicoperate'" class="launch">
      <div>
        <p>五项技术　/　每门四步</p>
        <h1>前端技术<br />实操实验</h1>
        <p>拆解三维模型，调整参数或运行代码，再用五道习题检查学习结果。</p>
        <div class="row">
          <RouterLink class="cta" to="/basicoperate/shoppage">进入实验目录 ↗</RouterLink
          ><RouterLink class="rim" to="/basicoperate/kaohe">考核说明</RouterLink>
        </div>
      </div>
      <nav aria-label="直接进入实验">
        <RouterLink
          v-for="(s, i) in [
            'Vue 组件',
            'JavaScript 数组',
            'ECharts 折线图',
            'Mock.js 模板',
            'Axios 请求',
          ]"
          :key="s"
          :to="'/lab/' + (i + 1)"
          :style="{ '--n': i }"
          ><b>0{{ i + 1 }}</b
          >{{ s }} <span>↗</span></RouterLink
        >
      </nav>
    </section>
    <RouterView v-else />
  </main>
</template>
<style scoped>
main {
  min-height: 100svh;
  background: #0a1013;
}
.launch {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 8vw;
  align-items: center;
  margin: auto;
  min-height: calc(100svh - var(--mast-h));
  padding: 5vh var(--edge);
  max-width: 1720px;
}
h1 {
  font-size: clamp(42px, 5.8vw, 105px);
  margin: 24px 0;
  line-height: 1.16;
}
p {
  max-width: 25em;
  line-height: 1.9;
}
.row {
  margin-top: 36px;
}
nav {
  transform: skewY(-10deg);
  width: 94%;
}
nav a {
  display: flex;
  gap: 2vw;
  align-items: center;
  font-size: clamp(21px, 2.25vw, 40px);
  font-weight: 600;
  padding: 0 6%;
  background: #17262c;
  color: white;
  height: clamp(72px, 11vh, 130px);
  border-bottom: 2px solid #0a1013;
  box-shadow: -9px 9px 0 #34585b;
  transform: translateX(calc(var(--n) * 1.4%));
  transition:
    transform 0.52s cubic-bezier(0.14, 0.9, 0.14, 1),
    background 0.35s;
}
nav a:nth-child(even) {
  background: #1c3339;
}
nav a:hover,
nav a:focus-visible {
  background: #a4eece;
  color:#0d2520;
  transform: translateX(-6%);
}
b {
  font-size: 16px;
}
span {
  margin-left: auto;
}
@media (max-width: 820px) {
  .launch {
    display: block;
    padding-block: 40px 70px;
  }
  nav {
    margin: 64px 0 0 7px;
  }
  nav a {
    height: 72px;
  }
}
@media (max-width: 820px) {
  .launch {
    padding-block: 3vh;
  }
  .launch nav {
    margin-top: 5vh;
  }
  .launch nav a {
    height: clamp(44px, 7.6svh, 80px);
  }
  h1 {
    margin: 10px 0;
    font-size: clamp(32px, 4.2svh, 42px);
  }
  br {
    display: none;
  }
  .row {
    margin-top: 18px;
  }
  p {
    line-height: 1.7;
  }
}
</style>
