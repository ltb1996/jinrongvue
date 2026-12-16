import type { Point } from './frost'
// Compare turns about the sampled centre, independent of direction and pointer speed.
export function loop(input: Point[], w: number, h: number) {
  if (input.length < 9) return
  // Sample at equal distances so a slow arc cannot pull the centre off axis.
  const path = [input[0]]
  for (let i = 1; i < input.length; i++) {
    const a = input[i - 1],
      b = input[i]
    const d = Math.hypot((b.x - a.x) * w, (b.y - a.y) * h)
    const n = Math.max(1, Math.round(d / 4))
    for (let j = 1; j <= n; j++)
      path.push({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n })
  }
  let x = 0,
    y = 0
  for (const p of path) {
    x += p.x
    y += p.y
  }
  x /= path.length
  y /= path.length
  let turn = 0,
    last = 0,
    length = 0,
    mean = 0,
    sq = 0
  const dist = (a: Point, b: Point) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h)
  for (const [i, p] of path.entries()) {
    const dx = (p.x - x) * w,
      dy = (p.y - y) * h
    const angle = Math.atan2(dy, dx)
    if (i) {
      turn += Math.atan2(Math.sin(angle - last), Math.cos(angle - last))
      length += dist(p, path[i - 1])
    }
    last = angle
    const r = Math.hypot(dx, dy)
    mean += r
    sq += r * r
  }
  mean /= path.length
  if (
    mean < Math.min(38, w * 0.082) ||
    Math.abs(turn) < 5.28 ||
    Math.abs(turn) > 7.5 ||
    length > mean * 9 ||
    dist(path[0], path[path.length - 1]) > mean * 0.62 ||
    sq / path.length > mean * mean * 1.14
  )
    return
  return { x, y, radius: mean }
}
