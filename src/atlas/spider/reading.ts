import type { Panel } from '../finance/data'
import { headers } from '../finance/schema'

export function fieldNames(panel: Panel) {
  if (!panel.excel) return [panel.dimension, ...panel.columns]
  const first = panel.id === 'cash' ? 6 : panel.id === 'balances' ? 3 : 1
  return [
    panel.id === 'balances' ? '源行' : headers[0],
    ...headers.slice(first, first + panel.columns.length),
  ]
}

// Keep dates and numbers tied to an exact record. Search the selected source first
// for ties, but prefer an exact date/field/value over another panel's partial hit.
export function lookup(panels: Panel[], current: number, input: string) {
  const word = input.trim().toLowerCase()
  if (!word) return
  let hit: { score: number; panel: number; row: number; columns: number[]; values: boolean } | undefined
  const rank = (name: string) =>
    name.toLowerCase() === word ? 3 : name.toLowerCase().includes(word) ? 1 : 0
  for (const [i, p] of panels.entries()) {
    const keys = fieldNames(p)
    function offer(score: number, row: number, columns: number[], values = false) {
      if (!score) return
      const adjusted = score + (i === current ? 0.1 : 0)
      if (!hit || adjusted > hit.score) hit = { score: adjusted, panel: i, row, columns, values }
    }
    const scores = p.columns.map((name, j) => Math.max(rank(name), rank(keys[j + 1])))
    const best = Math.max(...scores)
    const fields = scores.flatMap((n, j) => (n === best ? [j + 1] : []))
    const end = p.points.length - 1
    if (p.id === 'loans' && word === '贷款') offer(5, end, [1, 2])
    offer(best, end, fields)
    offer(Math.max(rank(p.title), rank(p.dimension), rank(keys[0])), end, [])
    for (const [j, r] of p.points.entries()) {
      const numeric = r.values.flatMap((n, k) => (String(n).toLowerCase() === word ? [k + 1] : []))
      offer(rank(r.key), j, [])
      if (numeric.length) offer(3, j, numeric, true)
    }
  }
  if (hit && panels[hit.panel].id === 'loans' && hit.columns.length > 1)
    hit.columns = hit.columns.filter((c) => c !== 3)
  return hit
}

export function passage(
  panel: Panel,
  index: number,
  columns: number[],
  takeValues: boolean,
  narrow: boolean,
) {
  const keys = fieldNames(panel)
  const width = keys.join('').length + panel.points[index].values.map(String).join('').length
  const count = narrow && width > 32 ? 2 : 3
  const start = Math.max(0, Math.min(index - count + 1, panel.points.length - count))
  if (panel.id === 'loans') keys[3] = '新增占比'
  return panel.points.slice(start, start + count).map((point, n) => ({
    point,
    index: start + n,
    parts: [point.key, ...point.values.map(String)].map((value, i) => ({
      i,
      value,
      name: keys[i],
      unit: panel.id === 'loans' && i === 3 ? '%' : '',
      grab: !columns.includes(i) ? null : i === 0 || takeValues ? 'value' : 'name',
      text: i === 0 ? value : keys[i] + ' ' + value + (panel.id === 'loans' && i === 3 ? '%' : ''),
    })),
  }))
}

// Partition the measured text, not the string length. A line break, font change or
// narrow viewport can turn a single reach into two stops.
export function stops<T extends { el: HTMLElement; at: { x: number; y: number } }>(
  items: T[],
  reach: number,
) {
  const route: T[][] = []
  for (const item of items) {
    const last = route.at(-1)
    if (
      last &&
      last.length < 4 &&
      last.every(
        (b) =>
          b.el.dataset.record === item.el.dataset.record &&
          Math.hypot(item.at.x - b.at.x, item.at.y - b.at.y) <= reach,
      )
    )
      last.push(item)
    else route.push([item])
  }
  return route
}
