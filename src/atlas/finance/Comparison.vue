<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { Panel } from './data'
const props = defineProps<{ panel: Panel; position: number }>()
const anchor = shallowRef<number>()
const current = computed(() => props.panel.points[props.position])
const base = computed(() => (anchor.value == null ? null : props.panel.points[anchor.value]))
import { delta } from './decimal'
</script>
<template>
  <div class="analysis">
    <div class="row">
      <button class="rim" v-if="anchor == null" @click="anchor = position">固定本条作比较</button>
      <button v-else class="link" @click="anchor = undefined">取消比较</button>
      <span class="sub">{{
        base ? '在表中选择另一条，查看同一列的数值差。' : '可在本表内任选两条记录对比。'
      }}</span>
    </div>
    <template v-if="base">
      <p class="sub">
        {{ current.key }}（行 {{ current.line }}）减去 {{ base.key }}（行 {{ base.line }}）
      </p>
      <dl aria-live="polite">
        <div v-for="(column, i) in panel.columns" :key="column">
          <dt>{{ column }}</dt>
          <dd>
            <small>{{ base.values[i] }} → {{ current.values[i] }}</small>
            <b
              >{{ delta(current.values[i], base.values[i])
              }}{{
                panel.id === 'loans' && i === 2 ? ' 个百分点' : panel.id === 'products' ? ' 万元' : ''
              }}</b
            >
          </dd>
        </div>
      </dl>
    </template>
  </div>
</template>
<style scoped>
.analysis {
  padding-top: 16px;
  border-top: 1px solid var(--line);
  margin-top: 18px;
}
.row {
  margin-bottom: 10px;
}
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(156px, 1fr));
  gap: 14px;
}
dt,
small {
  font-size: 14px;
  color: var(--quiet);
}
dd {
  margin: 0;
}
b {
  display: block;
  font-weight: 600;
  color: var(--blue);
  font-size: 24px;
  animation: slide 0.38s ease-out;
}
@keyframes slide {
  from {
    transform: translateY(6px);
    opacity: 0.45;
  }
}
</style>
