import { graphic, type EChartsCoreOption } from 'echarts/core'
import type { Panel } from './data'

const ink = '#d8eafa',
  cyan = '#60e7ff',
  amber = '#ffae58',
  violet = '#bcacff'
const fade = (color: string, to: string) =>
  new graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color },
    { offset: 1, color: to },
  ])
/** Reads the active global font family from the root element for ECharts rendering. */
export function pageFont(): string {
  return typeof document === 'undefined'
    ? 'Segoe UI, Microsoft YaHei, sans-serif'
    : getComputedStyle(document.documentElement).fontFamily || 'Segoe UI, Microsoft YaHei, sans-serif'
}

// Port of main's left-center, center-map, center-bottom, right-top and CapsuleChart.
export function wallChart(p: Panel, w: number, h: number): EChartsCoreOption {
  const flow = p.id === 'traffic',
    loan = p.id === 'loans'
  const f = Math.max(
    h < 105 ? 8 : 10,
    Math.min(w / (flow || loan ? 49 : 38), h / (flow ? 29 : 15), 17),
  )
  const keys = p.points.map((pt) => pt.key)
  const values = (i: number) => p.points.map((pt) => pt.values[i])
  const tooltip = {
    trigger: 'item',
    renderMode: 'richText',
    confine: true,
    backgroundColor: '#071627',
    borderColor: '#6996b4',
    textStyle: { color: '#fff', fontSize: Math.max(13, f) },
  }
  const common = {
    animation: false,
    color: [cyan, amber, violet],
    tooltip,
    textStyle: { color: ink, fontSize: f, fontFamily: pageFont() },
  }
  const legend = {
    selectedMode: false,
    top: 0,
    itemHeight: f * 0.65,
    itemWidth: 1.4 * f,
    textStyle: { color: ink, fontSize: f },
    itemGap: f,
  }
  if (p.id === 'trades') {
    return {
      ...common,
      color: ['#5aefb9', '#55b7ff', '#ff658e'],
      series: [
        {
          type: 'pie',
          radius: [Math.min(h * 0.27, w * 0.124), Math.min(h * 0.43, w * 0.194)],
          startAngle: 88,
          emphasis: { scaleSize: 3 },
          tooltip: { formatter: '{b}　{c} ({d}%)' },
          label: { show: false },
          data: p.points.map((pt) => ({ name: pt.key, value: pt.values[0] })),
        },
      ],
    }
  }
  if (p.id === 'radar')
    return {
      ...common,
      legend: { ...legend, orient: 'vertical', right: '1%', top: '5%' },
      color: [violet, '#61f6cf'],
      radar: {
        center: ['48%', '50%'],
        radius: Math.min(h * 0.37, h / 2 - f * 1.7 - 1),
        splitNumber: 5,
        axisNameGap: f * 0.34,
        axisName: { color: ink, fontSize: f },
        axisLine: { lineStyle: { color: '#719abb60' } },
        splitLine: { lineStyle: { color: '#7594ab66' } },
        splitArea: { areaStyle: { color: ['#41608420', '#526f9f33'] } },
        indicator: keys.map((name) => ({ name, max: Math.max(...values(0), ...values(1)) })),
      },
      series: [
        {
          type: 'radar',
          symbol: 'circle',
          symbolSize: f * 0.32,
          lineStyle: { width: f * 0.14 },
          data: p.columns.map((name, i) => ({
            name,
            value: values(i),
            areaStyle: { opacity: i ? 0.14 : 0.35 },
          })),
        },
      ],
    }
  const axis = {
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#6098b577' } },
    axisLabel: { color: ink, fontSize: f, hideOverlap: true },
    splitLine: { lineStyle: { color: '#97c7f322' } },
  }
  const grid = { left: f * 0.45, top: f * 0.58, bottom: f * 0.45, right: 2.65 * f, containLabel: true }
  if (p.id === 'products') {
    const max = Math.max(...values(0))
    return {
      ...common,
      grid: { ...grid, top: Math.max(1, f * 0.93 - h / 19), right: f * 3.25 },
      xAxis: { ...axis, type: 'value', min: 0, max, interval: max / 5, name: '万元', nameGap: 4 },
      yAxis: {
        ...axis,
        type: 'category',
        inverse: true,
        data: keys,
        splitLine: { show: false },
        axisLabel: { ...axis.axisLabel, interval: 0 },
      },
      series: [
        {
          type: 'bar',
          data: values(0),
          barWidth: '39%',
          showBackground: true,
          backgroundStyle: { color: '#a0c5ea18', borderRadius: 20 },
          label: { show: true, color: ink, fontSize: f, position: 'right', fontWeight: 600 },
          itemStyle: {
            borderRadius: 20,
            color: ({ dataIndex: i }: { dataIndex: number }) =>
              ['#68afff', cyan, '#49e0c4', '#98ecb7', '#ffce65', '#ff966c', '#ff83ad', '#8ec5ff'][i % 8],
          },
        },
      ],
    }
  }
  const tick = { ...axis, type: 'value', splitNumber: 5 }
  return {
    ...common,
    color: loan ? ['#76c9ff', violet, '#ff8bc8'] : [amber, cyan],
    legend,
    tooltip: {
      ...tooltip,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: ink, type: 'dashed' } },
      valueFormatter: (v:number) => String(v),
    },
    grid: { ...grid, top: f * (flow ? 3 : 1.95), right: f * (flow ? 2.95 : 0.65) },
    xAxis: {
      ...axis,
      type: 'category',
      data: keys,
      boundaryGap: loan || keys.length === 1,
      axisLabel: {
        ...axis.axisLabel,
        interval: 0,
        fontSize: f * 0.9,
        formatter: (s: string) => (flow && w < 440 ? s.slice(5) : s),
      },
    },
    yAxis: loan
      ? [
          tick,
          {
            ...tick,
            min: 0,
            max: 50,
            interval: 10,
            axisLabel: { ...axis.axisLabel, formatter: '{value}%' },
            splitLine: { show: false },
          },
        ]
      : {
          ...tick,
          axisLabel: {
            ...axis.axisLabel,
            formatter: (v: number) => (Math.abs(v) >= 1e6 ? v.toExponential(1) : String(v)),
          },
        },
    series: p.columns.map((name, i) => ({
      name,
      type: loan && i < 2 ? 'bar' : 'line',
      data: values(i),
      yAxisIndex: i === 2 ? 1 : 0,
      barWidth: '19%',
      barGap: '18%',
      smooth: 0.32,
      smoothMonotone: 'x',
      symbol: 'circle',
      symbolSize: f * 0.49,
      itemStyle:
        loan && i < 2
          ? {
              color: i ? fade('#d0afff', '#8365ca') : fade('#98dfff', '#378bd1'),
              borderRadius: [2, 2, 0, 0],
            }
          : loan
            ? { color: '#ff8bc8' }
            : undefined,
      lineStyle: { width: f * 0.16, color: loan ? '#ff8bc8' : undefined },
      areaStyle: flow
        ? { color: fade(i ? '#19c7edac' : '#fa873bac', i ? '#0a90dd10' : '#ff982209') }
        : undefined,
      tooltip: i === 2 ? { valueFormatter: (v: number) => v + '%' } : undefined,
    })),
  }
}
