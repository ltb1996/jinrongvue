<script setup lang="ts">
import { catalog, names } from '../../atlas/course'
import { shallowRef } from 'vue'
const active = shallowRef(0)
const patterns = [
  'M20 48L50 68L80 48M20 35L50 55L80 35M20 22L50 42L80 22',
  'M25 22V78H36 M75 22V78H64 M40 50H60',
  'M15 70L36 43L55 56L85 21',
  'M18 30H69M35 50H80M18 70H59',
  'M20 35H80L65 20 M80 65H20L35 80',
]
</script>
<template>
  <section class="wrap">
    <header class="row">
      <h1 class="lead">实验目录</h1>
      <RouterLink class="link" to="/basicoperate/kaohe">考核说明</RouterLink
      ><RouterLink class="rim" to="/basicoperate">返回入口</RouterLink>
    </header>
    <div class="directory">
      <nav aria-label="选择实验">
        <button
          class="item"
          v-for="(c, i) in catalog"
          :key="c.id"
          :aria-pressed="i === active"
          @click="active = i"
        >
          <svg
            viewBox="0 0 100 100"
            fill="none"
            stroke="currentColor"
            stroke-width="5"
            aria-hidden="true"
          >
            <path :d="patterns[i]" />
          </svg>
          <div>
            {{ c.title }}
            <h2>{{ names[i] }}</h2>
          </div>

          <span>{{ c.price }}</span
          ><b>›</b>
        </button>
      </nav>
      <article aria-live="polite">
        <svg width="94" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3">
          <path :d="patterns[active]" />
        </svg>
        <h2>{{ names[active] }}</h2>
        <p>{{ catalog[active].description }}</p>
        <div class="row">
          <RouterLink class="cta" :to="'/lab/' + (active + 1)">进入实验 ↗</RouterLink>
          <RouterLink class="rim" :to="'/lab/' + (active + 1) + '?step=2'">拆解原理</RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>
<style scoped>
header {
  margin-bottom: 34px;
}
h1 {
  margin-right: auto;
}
.item {
  display: grid;
  grid-template-columns: 7% 21% 1fr auto 32px;
  gap: 3%;
  align-items: center;
  border-top: 1px solid #afbfc6;
  padding: 22px 0;
}
.item:hover,
.item:focus-visible {
  background: white;
  transform: translateX(8px);
}
.item svg {
  transition: transform 0.45s;
  color: var(--blue);
}
.item:hover svg {
  transform: rotate(-12deg) scale(1.15);
}
h2 {
  font-size: clamp(22px, 2.4vw, 43px);
  margin-top: 5px;
}
p {
  color: #374561;
}
b {
  font-size: 25px;
}
span {
  color: #1931c5;
  font-size: 14px;
}
@media (max-width: 830px) {
  .item {
    grid-template-columns: 48px 1fr auto;
    gap: 12px;
  }
  p {
    grid-area: 2/1/3/4;
  }
  b {
    display: none;
  }
  span {
    font-size: 12px;
  }
}
.wrap {
  padding-block: clamp(15px, 4svh, 48px);
}
.directory {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 6vw;
  align-items: center;
}
.item {
  width: 100%;
  text-align: left;
  padding: clamp(7px, 1.6vh, 18px) 12px;
  grid-template-columns: 52px 1fr auto 24px;
}
.item[aria-pressed='true'] {
  background: white;
  box-shadow: inset 4px 0 var(--blue);
}
.item h2 {
  font-size: clamp(19px, 1.8vw, 33px);
  margin: 0;
}
article {
  color: #ecfff8;
  background: linear-gradient(140deg, #0c1b50, #2f53c8);
  padding: clamp(20px, 4vw, 66px);
  border-radius: 20px;
  view-transition-name: artifact;
}
article p {
  margin: 16px 0 24px;
  color: #f1f4ff;
  line-height: 1.9;
}
article .cta {
  background: var(--mint);
  color: #12275c;
}
@media (max-width: 830px) {
  .directory {
    display: block;
  }
  .item {
    grid-template-columns: 38px 1fr auto;
    padding: 6px 10px;
  }
  .item h2 {
    display: inline;
    font-size: 17px;
    margin-left: 8px;
  }
  .item div {
    font-size: 13px;
  }
  article > svg {
    display: none;
  }
  article {
    margin-top: 16px;
  }
  article p {
    line-height: 1.6;
    margin: 8px 0 14px;
  }
  header {
    margin-bottom: 16px;
  }
  header .rim {
    padding: 6px 8px;
  }
  .lead {
    font-size: 24px;
  }
}
@media (max-height: 720px) {
  .wrap {
    padding-block: 10px;
  }
  .item {
    padding-block: 5px;
  }
  article {
    padding: 14px;
    margin-top: 8px;
  }
}
</style>
