import * as T from 'three'
import { studio, place, ease, v } from './studio'
import { mark, week } from './ink'

// The same engraved face is bent into a paper wave, fanned out, then read as a bar.
function print(day: number) {
  const paper = document.createElement('canvas')
  paper.width = 384
  paper.height = 896
  const c = paper.getContext('2d')!
  const dye = c.createLinearGradient(0, 0, 355, 900)
  dye.addColorStop(0, '#e0ffee')
  dye.addColorStop(0.34, day % 2 ? '#49caca' : '#5b9dfa')
  dye.addColorStop(0.67, '#382a9e')
  dye.addColorStop(1, '#081a45')
  c.fillStyle = dye
  c.fillRect(0, 0, 384, 896)
  c.lineWidth = 1.5
  for (let i = 0; i < 114; i++) {
    c.strokeStyle = i % 4 ? '#d7fcff88' : '#fff4be'
    c.beginPath()
    for (let j = 0; j <= 80; j++) {
      const x = (384 * j) / 80
      c.lineTo(
        x,
        250 +
          5.2 * i +
          92 * Math.sin(j / 15 + i * 0.039 + day * 0.8) +
          27 * Math.cos(i * 0.103 + j * 0.25),
      )
    }
    c.stroke()
  }
  c.translate(192, 418)
  c.strokeStyle = '#ecffdcbf'
  for (let i = 0; i < 42; i++) {
    c.rotate(Math.PI / 21)
    c.beginPath()
    c.ellipse(52, 0, 118, 38, 0, 0, 2 * Math.PI)
    c.stroke()
  }
  c.resetTransform()
  c.lineWidth = 3
  c.strokeStyle = '#ffe1a1'
  for (const k of [7, 14]) c.strokeRect(k, k, 384 - 2 * k, 896 - 2 * k)
  c.fillStyle = '#102650'
  c.font = 'bold 34px Arial'
  c.fillText('USY', 33, 64)
  c.fillText('0' + (day + 1), 300, 64)
  c.textAlign = 'center'
  c.font = '116px Georgia'
  c.fillText(String(week[day]), 192, 189)
  c.fillStyle = '#fff3cd'
  c.font = '28px Consolas'
  c.fillText('SERIES    /    0' + (day + 1), 192, 849)
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
// Raise the coil in portrait so it clears the space for the incoming lesson.
export function lift(width: number, height: number) {
  return Math.min(height * 0.19, Math.max(0, (height - width) * 0.37))
}
export function sheets(scene: T.Scene) {
  const root = new T.Group()
  scene.add(root)
  const cards = week.map((_, i) => {
    const material = new T.MeshPhysicalMaterial({
      map: print(i),
      roughness: 0.39,
      metalness: 0.28,
      clearcoat: 0.18,
      color: 0xcecbe8,
      iridescence: 0.45,
      side: T.DoubleSide,
    })
    const mesh = place(root, new T.PlaneGeometry(1, 1, 16, 56), material)
    mesh.frustumCulled = false
    return mesh
  })

  function bend(t: number, weights: number[], progress = 1, aspect = 1) {
    const [coil, fan, wave, plot] = weights
    cards.forEach((mesh, i) => {
      const a = i - 3,
        h = week[i] / 80,
        phase = t * 0.78 + i * 0.78
      const anchor = mark(i / 6)
      const rise = T.MathUtils.smootherstep(progress - 0.022 * i, 0, 0.32)
      const fold = T.MathUtils.smootherstep(progress - 0.022 * i, 0.2, 0.82)
      const lift = (1 - fold) * rise
      const plane = 16 * Math.tan((17 * Math.PI) / 180)
      const width = Math.min(0.68, plane * aspect * 0.101)
      mesh.visible = rise > 0
      if (!mesh.visible) return
      const { position, uv } = mesh.geometry.attributes
      for (let n = 0; n < position.count; n++) {
        const u = uv.getX(n) - 0.5,
          w = uv.getY(n) - 0.5
        const angle = (i / 7) * Math.PI * 2 + w * 2.65 + t * 0.23 + u * 0.67
        const r = 1.53 + 0.34 * u + 0.36 * Math.cos(5 * w + 0.5)
        const f = -0.396 * a
        const bend = (w + 0.5) * 3.27
        const x =
          coil * r * Math.sin(angle) +
          fan * (u * 1.26 * Math.cos(f) - bend * Math.sin(f)) +
          wave * (a * 0.615 + u * 0.58) +
          plot * (a * 0.655 + u * 0.56)
        const y =
          coil * w * 3.44 +
          fan * (u * 1.26 * Math.sin(f) + bend * Math.cos(f) - 1.62) +
          wave * (2.9 * w + 0.62 * Math.sin(phase)) +
          plot * ((w + 0.5) * h - 1.68)
        const z =
          coil * r * Math.cos(angle) +
          fan * (0.14 * a + 0.32 * Math.sin(4 * w)) +
          wave * (0.93 * Math.sin(phase + 5 * w + u * 0.51)) +
          0.08 * plot * Math.cos(w * 5)
        if (fold === 1) position.setXYZ(n, x, y, z)
        else {
          // Each point is the top centre of one printed slip. Roll the
          // lower edge first and give successive dates a slight phase offset.
          const wave = Math.sin(5.9 * w + progress * 7 + i * 0.28)
          const edge = width * u * rise
          const startX =
            (anchor.x - 0.5) * plane * aspect + edge + 0.24 * lift * wave * Math.min(1, aspect)
          const startY = (0.5 - anchor.y) * plane + (w - 0.5) * width * 2.34 * rise + rise * width * 1.05
          const startZ = (0.38 * wave + 0.44 * (w - 0.5) + 0.9) * lift
          position.setXYZ(
            n,
            startX + (x - startX) * fold,
            startY + (y - startY) * fold,
            startZ + (z - startZ) * fold,
          )
        }
      }
      position.needsUpdate = true
      mesh.geometry.computeVertexNormals()
    })
  }
  return { root, bend }
}
type Rig = { app: ReturnType<typeof studio>; paper: ReturnType<typeof sheets>; phase: number }
export function folio(
  canvas: HTMLCanvasElement,
  chapter: () => number,
  loss: () => void,
  slot: HTMLElement,
  inherited?: Rig,
) {
  const app = inherited?.app ?? studio(canvas, loss)
  const { scene, camera } = app
  if (inherited) app.setLoss(loss)
  const { root, bend } = inherited?.paper ?? sheets(scene)
  const pointer = new T.Vector2(),
    look = new T.Vector2()
  function aim(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    pointer.set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5)
  }
  canvas.addEventListener('pointermove', aim)
  const weights = [0, 0, 0, 0]
  weights[chapter() - 1] = 1
  let approach = inherited ? 0 : 1
  let travel = inherited ? 1 : 0
  if (inherited) canvas.dataset.flight = 'true'
  // Offset the projection to the chapter slot without stretching the ink
  // surface. Keep the original context, environment and meshes in flight.
  function land(dt: number, still: boolean) {
    if (!travel) return
    travel = still || chapter() !== 1 ? 0 : Math.max(0, travel - dt / 1.08)
    if (!travel) {
      delete canvas.dataset.flight
      camera.clearViewOffset()
      app.resize()
      return
    }
    const b = slot.getBoundingClientRect(),
      w = canvas.clientWidth,
      h = canvas.clientHeight
    const f = 1 - T.MathUtils.smootherstep(travel, 0, 1)
    camera.setViewOffset(
      Math.max(1, w + (b.width - w) * f),
      Math.max(1, h + (b.height - h) * f),
      -b.left * f,
      lift(w, h) * (1 - f) - b.top * f,
      w,
      h,
    )
  }
  app.start((dt, clock, still) => {
    const t = clock + (inherited?.phase || 0)
    land(dt, still)
    look.lerp(pointer, still ? 0 : ease(5, dt))
    approach *= still ? 0 : 1 - ease(3.9, dt)
    for (let i = 0; i < 4; i++)
      weights[i] += ((i === chapter() - 1 ? 1 : 0) - weights[i]) * (still ? 1 : ease(4.7, dt))
    const [coil, fan, wave, plot] = weights
    camera.position.set(
      0.6 * fan + look.x * 1.6,
      wave * 1.2 - look.y * 1.5,
      (8.8 + 1.25 * fan + 0.35 * coil) / Math.min(1, camera.aspect) - approach * 5,
    )
    camera.position.z += (8 / Math.min(1, camera.aspect) - camera.position.z) * travel * travel
    camera.lookAt(v())
    root.rotation.set(
      -0.28 * coil + 0.05 * wave,
      0.25 * wave - 0.22 * fan + 0.11 * (1 - plot) * Math.sin(t * 0.52),
      0.34 * coil - 0.13 * wave - approach * 1.18,
    )
    bend(t, weights)
    return !still
  })
  return {
    wake: app.wake,
    destroy() {
      canvas.removeEventListener('pointermove', aim)
      app.destroy()
    },
  }
}
