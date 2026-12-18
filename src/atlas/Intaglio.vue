<script setup lang="ts">
import { onMounted, onBeforeUnmount, shallowRef, watch } from 'vue'
const props = defineProps<{ register: boolean; stopped: boolean }>()
const surface = shallowRef<HTMLCanvasElement>()
let frame = 0,
  observer: ResizeObserver | undefined
let draw = () => {}
onMounted(() => {
  const canvas = surface.value!,
    ctx = canvas.getContext('2d')
  if (!ctx) return
  const lean = (navigator.hardwareConcurrency || 4) <= 4
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    m = +props.register,
    time = 0,
    last = 0
  function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    tx = (e.clientX - rect.x) / rect.width - 0.5
    ty = (e.clientY - rect.y) / rect.height - 0.5
  }
  function leave() {
    tx = ty = 0
  }
  canvas.onpointermove = point
  canvas.onpointerleave = leave
  const tick = (now: number) => {
    frame = 0
    if (document.hidden) return
    const still = reduced.matches || props.stopped
    const dt = Math.min(65, now - last)
    if (!still && dt < (lean ? 50 : 30)) {
      frame = requestAnimationFrame(tick)
      return
    }
    last = now
    if (!still) time += dt * 0.00022
    const a = still ? 1 : 1 - Math.exp(-dt / 250)
    x += ((still ? 0 : tx) - x) * a
    y += ((still ? 0 : ty) - y) * a
    m += (+props.register - m) * a
    const w = canvas.width,
      h = canvas.height,
      scale = Math.min(w * 0.41, h * 0.435)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.translate(w * 0.49, h * 0.505)
    ctx.rotate(-0.52 + m * 0.43 + 0.09 * Math.sin(time) + x * 0.36)
    ctx.scale(scale, scale)
    const tau = Math.PI * 2,
      lines = lean ? 86 : w < 850 ? 112 : 177
    // Each section follows the changing local normal of an elliptical centreline.
    const twist = time * 0.58 + y * 1.4,
      tilt = 0.59 + 0.13 * Math.sin(time * 0.7) + y * 0.36
    for (let i = 0; i < lines; i++) {
      const u = (tau * i) / lines,
        p = u * 3 + twist
      const radius = 1 + 0.13 * Math.sin(p) + 0.08 * Math.cos(2 * u + time)
      const cx = Math.cos(u) * radius,
        cy = Math.sin(u) * radius * tilt
      const breadth = 0.32 + 0.07 * Math.sin(4 * u - twist) + m * 0.09
      const light = (1 + Math.cos(u * 2 + twist)) / 2
      ctx.beginPath()
      for (let j = 0; j <= 84; j++) {
        const v = (tau * j) / 84,
          r = breadth * (1 + 0.12 * Math.cos(v * 3 + p) + 0.09 * m * Math.sin(5 * v - p))
        const nx = r * Math.cos(v),
          nz = r * Math.sin(v)
        const xx = cx + nx * Math.cos(u) - 0.29 * nz * Math.cos(p)
        const yy =
          cy + nx * Math.sin(u) * tilt + nz * 0.96 + 0.26 * Math.sin(2 * u + twist) + m * 0.24 * Math.sin(p)
        ctx.lineTo(xx, yy)
      }
      ctx.closePath()
      ctx.strokeStyle =
        i % 15 === 0
          ? '#ccf4ff'
          : 'rgba(' +
            Math.round(49 + 70 * light) +
            ',' +
            Math.round(118 + 79 * light) +
            ',' +
            Math.round(155 + 76 * light) +
            ',.74)'
      ctx.lineWidth = ((i % 15 === 0 ? 1.6 : 1.03) * Math.min(lean ? 1.25 : 2, devicePixelRatio)) / scale
      ctx.stroke()
    }
    if (!still) frame = requestAnimationFrame(tick)
  }
  draw = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(tick)
  }
  observer = new ResizeObserver(() => {
    const d = Math.min(lean ? 1.25 : 2, devicePixelRatio)
    canvas.width = Math.max(1, canvas.clientWidth * d)
    canvas.height = Math.max(1, canvas.clientHeight * d)
    draw()
  })
  observer.observe(canvas)
  reduced.onchange = draw
  document.addEventListener('visibilitychange', draw)
  cleanup = () => {
    reduced.onchange = null
    document.removeEventListener('visibilitychange', draw)
  }
})
let cleanup = () => {}
watch(
  () => [props.stopped, props.register],
  () => draw(),
)
onBeforeUnmount(() => {
  cleanup()
  cancelAnimationFrame(frame)
  observer?.disconnect()
})
</script>
<template><canvas ref="surface" aria-hidden="true" /></template>
