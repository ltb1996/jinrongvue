<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, shallowRef, watch } from 'vue'
import { init, use, type ECharts, type EChartsCoreOption } from 'echarts/core'
import { GridComponent, LegendComponent, RadarComponent, TooltipComponent } from 'echarts/components'
import { LineChart, BarChart, PieChart, RadarChart } from 'echarts/charts'
import { SVGRenderer } from 'echarts/renderers'
import { wallChart } from './wallCharts'
import type { Panel } from './data'
use([
  GridComponent,
  LegendComponent,
  RadarComponent,
  TooltipComponent,
  LineChart,
  BarChart,
  PieChart,
  RadarChart,
  SVGRenderer,
])
const props = defineProps<{ panel: Panel; selected?: number; terminal?: boolean; wall?: boolean }>()
const total = computed(() => props.panel.points.reduce((n, r) => n + r.values[0], 0))
const el = shallowRef<HTMLElement>()
const emit = defineEmits<{ select: [index: number] }>()
let chart: ECharts | undefined, observer: ResizeObserver | undefined
function config(p: Panel, w: number): EChartsCoreOption {
  const dark = props.terminal || p.id === 'traffic',
    loan = p.id === 'loans'
  const ink = dark ? '#e0ebff' : '#41506c'
  const keys = p.points.map((r) => r.key)
  const colors = props.terminal
    ? ['#ff5664', '#f7e9df', '#e8a04d']
    : dark
      ? ['#8bf6d6', '#ffa570']
      : ['#2646c7', '#0b987f', '#cb631f']
  const series = (i: number) => p.points.map((r) => r.values[i])
  const common = {
    animation: false,
    color: colors,
    textStyle: { fontFamily: 'Segoe UI, Microsoft YaHei, sans-serif', color: ink },
    tooltip: {
      trigger: 'item',
      renderMode: 'richText',
      confine: true,
      backgroundColor: '#fff',
      textStyle: { color: '#152548', fontSize: 13 },
    },
    legend: {
      selectedMode: false,
      bottom: 0,
      itemHeight: 8,
      itemWidth: 15,
      textStyle: { color: ink, fontSize: 12 },
    },
  }
  if (p.id === 'trades') {
    const sum = series(0).reduce((s, n) => s + n, 0)
    return {
      ...common,

      series: [
        {
          type: 'pie',
          center: ['50%', '43%'],
          radius: ['47%', '68%'],
          label: { show: false },
          emphasis: { scaleSize: 4 },
          tooltip: { formatter: '{b}　{c} ({d}%)' },
          data: p.points.map((r) => ({ name: r.key, value: r.values[0] })),
        },
      ],

      legend: {
        ...common.legend,
        formatter: (key: string) =>
          key + ' ' + ((100 * series(0)[keys.indexOf(key)]) / sum).toFixed(1) + '%',
      },
    }
  }
  if (p.id === 'radar') {
    return {
      ...common,
      radar: {
        center: ['50%', '43%'],
        radius: '57%',
        splitNumber: 4,
        axisName: { color: ink },
        indicator: keys.map((name) => ({ name, max: Math.max(...series(0), ...series(1)) })),
      },
      series: [
        {
          type: 'radar',
          symbolSize: 5,
          data: p.columns.map((name, i) => ({ name, value: series(i), areaStyle: { opacity: 0.1 } })),
        },
      ],
    }
  }
  const axis = {
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { color: ink, fontSize: 12 },
    splitLine: { lineStyle: { color: dark ? '#ffffff26' : '#e1e5f0' } },
  }
  if (p.id === 'products' || p.id === 'clients') {
    return {
      ...common,
      legend: { show: false },
      grid: { left: 4, right: 65, top: 6, bottom: 24, containLabel: true },
      xAxis: {
        ...axis,
        type: 'value',
        min: 0,
        max: Math.max(...series(0)),
        splitNumber: 5,
        interval: Math.max(...series(0)) / 5,
        axisLabel: { fontSize: 11, hideOverlap: true, formatter: (v: number) => String(Math.ceil(v)) },
      },
      yAxis: { ...axis, type: 'category', data: keys, inverse: true, splitLine: { show: false } },
      series: [
        {
          type: 'bar',
          data: series(0),
          barMaxWidth: 16,
          showBackground: true,
          backgroundStyle: { color: '#edf2fc' },
          label: { show: true, position: 'right', color: ink, fontWeight: 600 },
          itemStyle: { color: colors[0] },
        },
      ],
    }
  }
  const tick = { ...axis, type: 'value' }
  return {
    ...common,
    tooltip: {
      ...common.tooltip,
      trigger: 'axis',
      valueFormatter: (value: number) => String(value),
      axisPointer: { type: 'line', lineStyle: { color: ink } },
    },
    grid: { left: 5, right: loan ? 8 : 16, top: 20, bottom: 44, containLabel: true },
    xAxis: {
      ...axis,
      data: keys,
      type: 'category',
      boundaryGap: true,
      splitLine: { show: false },
      axisLabel: {
        color: ink,
        fontSize: 11,
        hideOverlap: true,
        interval: w < 420 ? 1 : 0,
        formatter: (s: string) => (w < 530 && !loan ? s.slice(5) : s),
      },
    },
    yAxis: loan
      ? [
          tick,
          {
            ...tick,
            axisLabel: { formatter: '{value}%' },
            splitLine: { show: false },
            min: 0,
            max: 100,
          },
        ]
      : tick,
    series: p.columns.map((name, i) => ({
      type: loan && i < 2 ? 'bar' : 'line',
      data: series(i),
      name,
      yAxisIndex: i === 2 ? 1 : 0,
      barMaxWidth: 28,
      symbol: 'circle',
      symbolSize: w > 490 ? 8 : 6,
      lineStyle: { width: 2.6 },
      areaStyle: dark ? { opacity: 0.08 } : undefined,
      emphasis: { focus: 'series' },
    })),
  }
}
function paint() {
  if (chart && el.value) {
    chart.resize()
    chart.setOption(
      props.wall
        ? wallChart(props.panel, el.value.clientWidth, el.value.clientHeight)
        : config(props.panel, el.value.clientWidth),
      { notMerge: true },
    )
    if (props.selected != null && props.panel.id !== 'radar')
      chart.dispatchAction({ type: 'highlight', dataIndex: props.selected })
  }
}
onMounted(() => {
  chart = init(el.value, undefined, { renderer: 'svg' })
  chart.on('click', (e) => {
    if (e.dataIndex >= 0) emit('select', props.panel.id === 'radar' ? 0 : e.dataIndex)
  })
  observer = new ResizeObserver(paint)
  observer.observe(el.value!)
  paint()
})
watch(() => props.panel, paint)
watch(
  () => props.selected,
  (i, old) => {
    if (!chart || props.panel.id === 'radar') return
    if (i == null) chart.dispatchAction({ type: 'hideTip' })
    if (old != null) chart.dispatchAction({ type: 'downplay', dataIndex: old })
    if (i != null) {
      chart.dispatchAction({ type: 'highlight', dataIndex: i })
      chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: i })
    }
  },
)
onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
})
</script>
<template>
  <div class="plot" :class="{ donut: wall && panel.id === 'trades' }">
    <div ref="el" class="canvas" aria-hidden="true" />
    <template v-if="wall && panel.id === 'trades'">
      <div class="sum">
        <b>{{ total.toLocaleString('en-US') }}</b
        >合计
      </div>
      <button v-for="(r, i) in panel.points" :key="r.key" class="slice" @click="emit('select', i)">
        {{ r.key }}<br />{{ r.values[0] }} · {{ ((100 * r.values[0]) / total).toFixed(2) }}%
      </button>
    </template>
    <div v-if="!wall && panel.id === 'trades'" class="center">
      <b>{{ panel.points.reduce((n, p) => n + p.values[0], 0).toLocaleString('en-US') }}</b
      >三项合计
    </div>
  </div>
</template>
<style scoped>
.plot {
  position: relative;
  width: 100%;
  min-width: 0;
  height: var(--plot, 244px);
}
.canvas {
  height: 100%;
  width: 100%;
}
.center {
  position: absolute;
  left: 50%;
  top: 43%;
  transform: translate(-50%, -50%);
  text-align: center;
  font-size: 13px;
  pointer-events: none;
}
.center b {
  display: block;
  color: var(--ink);
  font-size: clamp(19px, 1.8vw, 30px);
  line-height: 1.2;
}
.donut {
  container-type: size;
}
.slice,
.sum {
  position: absolute;
  font-size: min(2.8cqw, 7cqh, 17px);
  line-height: 1.45;
}
.sum {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  pointer-events: none;
}
.sum b {
  display: block;
  font-size: 1.38em;
  line-height: 1.15;
}
.slice {
  right: 0;
  bottom: 6%;
  text-align: left;
  width: 29%;
  color: #5aefb9;
}
.slice:nth-of-type(2) {
  left: 0;
  top: 6%;
  bottom: auto;
  color: #83c7ff;
  text-align: right;
}
.slice:nth-of-type(3) {
  top: 6%;
  bottom: auto;
  color: #ff8eab;
}
.slice:hover {
  text-decoration: underline;
}
</style>
