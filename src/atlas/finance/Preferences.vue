<script setup lang="ts">
import { onMounted, shallowRef, onBeforeUnmount, computed } from 'vue'
import dayjs from 'dayjs'
import { useSettingStore } from '@/stores/setting/setting'
const settings = useSettingStore(),
  modal = shallowRef<HTMLDialogElement>()
const now = shallowRef(dayjs())
const week = computed(() =>
  Math.min(20, Math.max(0, Math.ceil((now.value.startOf('day').diff(dayjs('2025-09-11'), 'day') + 1) / 7))),
)
let timer = 0
onMounted(() => {
  timer = window.setInterval(() => (now.value = dayjs()), 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>
<template>
  <button class="rim" @click="modal?.showModal()">显示设置</button>
  <dialog ref="modal" aria-labelledby="settings">
    <header class="row">
      <h2 id="settings">显示设置</h2>
      <button class="rim" @click="modal?.close()">关闭 ×</button>
    </header>
    <label><input type="checkbox" v-model="settings.isScale" /> 大屏适配 · 紧凑布局</label>
    <label
      ><input type="checkbox" v-model="settings.indexConfig.leftBottomSwiper" /> 轮播现金余额记录</label
    >
    <label
      ><input type="checkbox" v-model="settings.indexConfig.rightBottomSwiper" /> 轮播经营现金记录</label
    >
    <p class="sub">
      大屏模式收紧间距，窄屏保持可读字号。指针停留或键盘聚焦时停止轮播，系统减弱动效时改为手动翻页。
    </p>
    <p class="sub">
      {{
        settings.volatile
          ? '浏览器存储不可用，设置仅本次有效。'
          : '在此浏览器保存显示偏好，导入内容仅本次查看有效。'
      }}
    </p>
    <footer>
      本机时间　{{ now.format('YYYY-MM-DD HH:mm:ss') }}　星期{{ '日一二三四五六'[now.day()]
      }}<br />原课件学期第 {{ week }} 周 · 2025-09-11 起，最多 20 周
    </footer>
  </dialog>
</template>
<style scoped>
header {
  justify-content: space-between;
  margin-bottom: 24px;
}
dialog {
  max-width: min(92vw, 475px);
}
label {
  display: block;
  padding: 15px 0;
  cursor: pointer;
  border-top: 1px solid var(--line);
}
input {
  accent-color: var(--blue);
  width: 18px;
  height: 18px;
  vertical-align: middle;
  margin-right: 12px;
}
p,
footer {
  margin-top: 18px;
}
footer {
  background: var(--fog);
  padding: 14px;
  font-size: 14px;
}
</style>
