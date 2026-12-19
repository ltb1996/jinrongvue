<script setup lang="ts">
import { shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import ShowTools from './ShowTools.vue'
import { sections } from './sections'
import { useShow } from './exhibition'
import Brand from './Brand.vue'
const { home } = useShow()
const menu = shallowRef<HTMLDialogElement>()
const route = useRoute()
function active(url: string) {
  return (
    route.path.startsWith(url) ||
    (url === '/knowledge' && route.name === 'teachvue') ||
    (url === '/basicoperate' && route.name === 'lab')
  )
}
</script>
<template>
  <header class="mast">
    <RouterLink to="/projectindex" aria-label="三亚学院商学院 · USY 项目介绍"><Brand /></RouterLink>
    <nav aria-label="主导航">
      <RouterLink
        v-for="[title, url] in sections"
        :key="url"
        :to="url"
        :class="{ active: active(url) }"
        >{{ title }}</RouterLink
      >
    </nav>
    <button class="menu" @click="menu?.showModal()">导航 ☰</button>
    <dialog ref="menu" aria-label="站点导航">
      <button class="rim" @click="menu?.close()">关闭 ×</button
      ><RouterLink
        v-for="[title, url] in sections"
        :key="url"
        :to="url"
        :class="{ active: active(url) }"
        @click="menu?.close()"
        >{{ title }}</RouterLink
      >
    </dialog>
    <ShowTools v-if="home" /><RouterLink v-else to="/login" class="back">返回登录</RouterLink>
  </header>
</template>
<style scoped>
.mast {
  padding: 0 var(--edge);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: var(--mast-h);
  min-height: var(--mast-h);
  background: #0a0d10;
  color: #e3e9ea;
  border-bottom: 1px solid #252d32;
  font-size: 15px;
}
.mast > a {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  border-radius: 6px;
}
.mast > a:hover {
  opacity: 0.9;
}
.back {
  font-size: 14px;
  color: #acbdc8;
  justify-self: end !important;
}
nav {
  display: flex;
  gap: clamp(16px, 3.3vw, 72px);
  white-space: nowrap;
  height: 100%;
}
nav a {
  display: flex;
  align-items: center;
  position: relative;
}
nav a:after {
  content: '';
  position: absolute;
  bottom: 0;
  background: currentColor;
  width: 100%;
  height: 2px;
  transform: scaleX(0);
  transition: transform 0.4s cubic-bezier(0.17, 0.9, 0.32, 1);
  transform-origin: left;
}
nav .active {
  font-weight: bold;
}
nav a:hover:after,
nav .active:after {
  transform: scaleX(1);
}
@media (max-width: 740px) {
  .mast {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 42px 1fr;
    gap: 0 8px;
    font-size: min(14px, 3.8vw);
  }
  nav {
    grid-area: 2/1/3/3;
    justify-content: space-between;
    gap: 0;
  }
}
.menu {
  display: none;
}
dialog .active {
  font-weight: 700;
  border-left: 3px solid currentColor;
  padding-left: 12px;
}
dialog a {
  display: block;
  padding: 14px;
  border-bottom: 1px solid var(--line);
}
@media (max-width: 740px) and (max-height: 790px) {
  .mast {
    grid-template-columns: 1fr auto 1fr;
    grid-template-rows: 1fr;
  }
  nav {
    display: none;
  }
  .menu {
    display: block;
  }
}
</style>
