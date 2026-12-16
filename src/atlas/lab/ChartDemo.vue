<script setup lang="ts">
import { onMounted, onBeforeUnmount, shallowRef } from 'vue'
import { init, use, type ECharts } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
use([LineChart, GridComponent, TooltipComponent, SVGRenderer])
const props = defineProps<{ values: number[] }>()
const el = shallowRef<HTMLElement>()
let chart: ECharts | undefined, observer: ResizeObserver | undefined
onMounted(() => {
  chart = init(el.value, undefined, { renderer: 'svg' })
  chart.setOption({
    animation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    tooltip: { trigger: 'axis', renderMode: 'richText' },
    grid: { left: 50, right: 28, top: 30, bottom: 38 },
    xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
    yAxis: { type: 'value' },
    series: [{ data: props.values, type: 'line', color: '#2946ce', symbolSize: 8 }],
  })
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(el.value!)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
})
</script>
<template>
  <div ref="el" style="height: 280px" />
  <p>{{ values.join(' · ') }}</p>
</template>
