<script setup lang="ts">
import { onMounted, onBeforeUnmount, shallowRef, watch } from 'vue'
import { init, use, type ECharts } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer, CanvasRenderer } from 'echarts/renderers'
use([LineChart, GridComponent, TooltipComponent, SVGRenderer, CanvasRenderer])
const props = defineProps<{
  values: number[]
  renderer?: 'svg' | 'canvas'
  limit?: number
  selected?: number
}>()
const emit = defineEmits<{ select: [day: number] }>()
const el = shallowRef<HTMLElement>()
let chart: ECharts | undefined, observer: ResizeObserver | undefined
onMounted(() => {
  chart = init(el.value, undefined, { renderer: props.renderer ?? 'svg' })
  chart.on('click', (event) => emit('select', event.dataIndex))
  render()
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(el.value!)
})
watch(() => [props.values, props.limit, props.selected], render)
function render() {
  if (!chart) return
  chart.setOption({
    animation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    tooltip: { confine: true, trigger: 'axis', renderMode: 'richText' },
    grid: props.limit
      ? { left: 35, right: 20, top: 12, bottom: 24 }
      : { left: 50, right: 28, top: 30, bottom: 38 },
    xAxis: { axisLabel:{color:'#c3dbe5'},type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
    yAxis: { axisLabel:{color:'#c3dbe5'}, splitLine:{lineStyle:{color:'#324455'}},type: 'value', max: props.limit, splitNumber: props.limit ? 2 : 5 },
    series: [
      {
        data: props.values.map((value, i) => ({
          value,
          symbolSize: i === props.selected ? 13 : 7,
          itemStyle: { color: i === props.selected ? '#ff9c5c' : '#6ae1d0' },
        })),
        type: 'line',
        color: '#6ae1d0',
        symbol: 'circle',
        showAllSymbol: true,
      },
    ],
  })
}
onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
})
</script>
<template>
  <div ref="el" style="height: var(--plot-size, 210px)" />
  <p v-if="!limit">{{ values.join(' · ') }}</p>
</template>
