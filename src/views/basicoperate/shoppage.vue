<script setup lang="ts">
import { catalog, names } from '../../atlas/course'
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
    <RouterLink class="item" v-for="(c, i) in catalog" :key="c.id" :to="'/lab/' + c.id">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5" aria-hidden="true">
        <path :d="patterns[i]" />
      </svg>
      <div>
        {{ c.title }}
        <h2>{{ names[i] }}</h2>
      </div>
      <p>{{ c.description }}</p>
      <span>{{ c.price }}</span
      ><b>↗</b></RouterLink
    >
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
</style>
