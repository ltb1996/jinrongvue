import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt)
export function finish(color: string, metalness = 0.48, roughness = 0.26) {
  return new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
}
export function place(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function filament(g: T.Object3D, pts: T.Vector3[], r: number, m: T.Material, closed = false) {
  return place(
    g,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), Math.max(24, pts.length * 2), r, 7, closed),
    m,
  )
}
export function dispose(root: T.Object3D) {
  const materials = new Set<T.Material>(),
    geometries = new Set<T.BufferGeometry>()
  root.traverse((item) => {
    if ('geometry' in item && item.geometry instanceof T.BufferGeometry) geometries.add(item.geometry)
    if ('material' in item)
      for (const m of [item.material].flat()) if (m instanceof T.Material) materials.add(m)
  })
  for (const m of materials) {
    if ('map' in m && m.map instanceof T.Texture) m.map.dispose()
    m.dispose()
  }
  for (const g of geometries) g.dispose()
}
export function studio(canvas: HTMLCanvasElement, onLoss: () => void) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!gl) throw Error('No WebGL 2')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.05, 110)
  const room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer)
  const env = pm.fromScene(room, 0.025, 0.1, 80, { size: 128 })
  scene.environment = env.texture
  room.dispose()
  pm.dispose()
  const key = new T.DirectionalLight('#fff2d7', 2.65),
    rim = new T.DirectionalLight('#97e6ff', 3.1)
  key.position.set(-4, 6, 4)
  rim.position.set(4, 2, -4)
  scene.add(key, rim, new T.HemisphereLight(0xedefff, 0x8a91eb, 0.68))
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let ratio = Math.min(1.75, devicePixelRatio),
    frame = 0,
    prev = 0,
    samples = 0,
    elapsed = 0,
    slow = 0,
    fast = 0
  let draw: (dt: number, clock: number, still: boolean) => boolean
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w < 1 || h < 1) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(w, h, Math.min(ratio, Math.sqrt(2100000 / (w * h))))
    wake()
  }
  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function tick(t: number) {
    frame = 0
    if (document.hidden) return
    const raw = prev ? (t - prev) / 1000 : 0,
      dt = Math.min(raw || 0.016, 0.085)
    prev = t
    if (raw > 0 && raw < 1) {
      samples++
      if (raw > 0.036) slow++
      if (raw < 0.019) fast++
      if (samples >= 36) {
        const next =
          slow > 16
            ? Math.max(0.7, ratio * 0.78)
            : fast > 32
              ? Math.min(1.75, devicePixelRatio, ratio + 0.12)
              : ratio
        if (next !== ratio) {
          ratio = next
          resize()
        }
        slow = fast = samples = 0
      }
    }
    if (!motion.matches) elapsed += dt
    const again = draw(dt, elapsed, motion.matches)
    renderer.render(scene, camera)
    canvas.dataset.ready = 'true'
    if (again) wake()
    else prev = 0
  }
  const observer = new ResizeObserver(resize)
  canvas.addEventListener('webglcontextlost', onLoss)
  document.addEventListener('visibilitychange', wake)
  motion.addEventListener('change', wake)
  return {
    camera,
    scene,
    wake,
    resize,
    setLoss(fn: () => void) {
      canvas.removeEventListener('webglcontextlost', onLoss)
      onLoss = fn
      canvas.addEventListener('webglcontextlost', onLoss)
    },
    start(fn: typeof draw) {
      elapsed = 0
      draw = fn
      observer.observe(canvas)
      resize()
    },
    destroy() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', onLoss)
      motion.removeEventListener('change', wake)
      document.removeEventListener('visibilitychange', wake)
      dispose(scene)
      env.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
