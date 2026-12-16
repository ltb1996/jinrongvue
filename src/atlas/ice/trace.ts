import type { Point } from './frost'
// On devices with WebGL unavailable, retain free drawing, pressure and frost recovery.
export function trace(
  canvas: HTMLCanvasElement,
  present?: (x: number, y: number, held: boolean) => void,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  let raf = 0,
    prev: Point | undefined,
    last = 0,
    until = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const d = Math.min(1.4, devicePixelRatio)
    canvas.width = Math.ceil(w * d)
    canvas.height = Math.ceil(h * d)
    ctx!.setTransform(d, 0, 0, d, 0, 0)
  }
  function recover(t: number) {
    raf = 0
    const dt = Math.min(t - last, 2000)
    if (t >= until) {
      ctx!.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    if (dt >= 50) {
      ctx!.globalCompositeOperation = 'destination-out'
      ctx!.fillStyle = 'rgba(0,0,0,' + (1 - Math.exp(-dt * 0.0011)) + ')'
      ctx!.fillRect(0, 0, canvas.width, canvas.height)
      last = t
    }
    raf = requestAnimationFrame(recover)
  }
  const watch = new ResizeObserver(resize)
  watch.observe(canvas)
  resize()
  canvas.dataset.ready = '2d'
  return {
    move(p: Point, held: boolean, speed: number) {
      present?.(p.x, p.y, held)
      if (!held) {
        prev = undefined
        return
      }
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      const a = prev || p
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineCap = 'round'
      const width = Math.min(w, h) * (0.105 - 0.045 * Math.min(1, speed / 1.9))
      ctx.beginPath()
      ctx.moveTo(a.x * w, a.y * h)
      ctx.lineTo(p.x * w, p.y * h)
      ctx.strokeStyle = 'rgba(239,255,246,.74)'
      ctx.lineWidth = width + 3
      ctx.stroke()
      ctx.strokeStyle = '#367364'
      ctx.lineWidth = width
      ctx.stroke()
      prev = p
      until = performance.now() + 4500
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(recover)
      }
    },
    reveal(_p: Point, t: number) {
      canvas.style.opacity = String(1 - t)
    },
    destroy() {
      cancelAnimationFrame(raf)
      watch.disconnect()
    },
  }
}
