import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Lesson } from '../folio'
import { dispose } from './studio'

const vermilion = '#ff451d',
  paper = '#f6f0df',
  charcoal = '#353332',
  red = '#d22c0a'
type Pose = { p: T.Vector3; q: T.Quaternion; s: T.Vector3; c: T.Color }
const axis = new T.Vector3(0, 0, 1),
  tau = Math.PI * 2
// The unit of the sculpture changes with the question. Each blade, graduation,
// file or bar segment is accounted for in the labels next to the visual.
function layout(m: Lesson) {
  const poses: Pose[] = []
  function add(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'ZXY'))
    poses.push({ p: new T.Vector3(x, y, z), s: new T.Vector3(w, h, d), q, c: new T.Color(color) })
  }
  if (m.i === 0) {
    for (const inner of [false, true]) {
      const count = inner ? m.added : m.balance
      for (let j = 0; j < count; j++) {
        const a = (j * tau) / count + (m.alt ? 0.71 : 0) + (inner ? 0.28 : 0)
        const curve = Math.sin(a * 2 + 0.12)
        const r = inner ? 1.39 : 3.14
        const z = (inner ? 0.46 : 0.0) + 0.61 * Math.cos(a - 0.5) + curve * 0.32
        add(
          inner ? vermilion : paper,
          r * Math.sin(a),
          r * Math.cos(a),
          z,
          inner ? 0.136 : 0.154,
          inner ? 0.99 : 1.69,
          inner ? 1.33 : 1.62,
          -a,
          curve * 0.28,
          (inner ? -0.15 : 0.16) + 0.13 * Math.cos(a),
        )
      }
    }
  } else if (m.i === 1) {
    // Two identical scales. Enlarging one percentage point changes both
    // the lower bound and the unit of a graduation, never the recorded values.
    m.zoom.forEach((fill, j) => {
      for (let k = 0; k < 100; k++) {
        const active = k < Math.round(fill)
        const major = k % 10 === 0
        add(
          active ? (j ? red : vermilion) : paper,
          (j - 0.5) * 4.1,
          (k - 49.5) * 0.074,
          (active ? 0.56 : 0) - 0.08 * j,
          major ? 3.5 : 3.08,
          0.068,
          active ? 1.27 : 0.82,
          0,
          0,
          0,
        )
      }
    })
  } else if (m.i === 2) {
    for (let j = 0; j < 8; j++) {
      const lit = m.connected[j]
      const x = ((j % 4) - 1.5) * 2.28,
        y = j < 4 ? 1.95 : -1.95
      for (let k = 0; k < 12; k++) {
        const t = k / 11
        add(
          lit ? (k === 11 ? vermilion : red) : k === 11 ? charcoal : paper,
          x + 0.21 * t,
          y - 0.22 * t + (lit ? 0.28 : 0),
          k * 0.123 + (lit ? 0.74 : 0),
          1.92,
          2.76,
          0.106,
          lit ? -0.13 * t : 0,
        )
      }
      add(
        lit ? red : charcoal,
        x - 0.25,
        y + 1.31 + (lit ? 0.28 : 0),
        1.24 + (lit ? 0.74 : 0),
        0.88,
        0.51,
        0.1,
      )
    }
  } else {
    m.values.forEach((n, j) => {
      const step = 8 / m.scale
      const x = (j - 2.5) * 1.54
      const y = -3.72
      for (let k = 0; k < n; k++)
        add(j === 5 ? vermilion : paper, x, y + (k + 0.5) * step, 0, 1.29, 0.91 * step, 1.72)
      add(charcoal, x, y - 0.13, 0, 1.34, 0.092, 1.76)
      add(charcoal, x, y + 8, -0.79, 1.31, 0.036, 0.15)
    })
  }
  return poses
}

function view(m: Lesson) {
  const [x, y, z, k] = [
    [0.56, -0.43, -0.29, 1.1],
    [0.115, -0.152, 0, 1],
    [0.29, -0.29, 0, 0.98],
    [0.21, -0.13, 0, 0.98],
  ][m.i]
  return { q: new T.Quaternion().setFromEuler(new T.Euler(x, y, z)), k }
}
export function folds(canvas: HTMLCanvasElement, loss: () => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) throw Error('WebGL unavailable')
  const r = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  const small = (navigator.hardwareConcurrency || 8) <= 4 || matchMedia('(max-width:650px)').matches
  r.shadowMap.enabled = !small
  r.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80),
    group = new T.Group()
  camera.position.set(0, 0, 28)
  // Labels sit on the actual file covers and graph scales, in world coordinates.
  const stamps = new T.Group()
  group.add(stamps)
  const print = new T.PlaneGeometry(1, 1)
  function stamp(title: string, x: number, y: number, z: number, w: number, white = false, rot = 0) {
    const sheet = document.createElement('canvas')
    sheet.width = 384
    sheet.height = 144
    const ctx = sheet.getContext('2d')!
    ctx.fillStyle = white ? '#fffbed' : '#2f2d27'
    ctx.font = '600 94px "Segoe UI","Microsoft YaHei",sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(title, 192, 71, 370)
    const map = new T.CanvasTexture(sheet)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy())
    const label = new T.Mesh(
      print,
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    )
    label.position.set(x, y, z)
    label.scale.set(w, w * 0.375, 1)
    label.rotation.z = rot
    stamps.add(label)
  }
  function resetLabels() {
    for (const label of stamps.children) {
      const mat = (label as T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>).material
      mat.map?.dispose()
      mat.dispose()
    }
    stamps.clear()
  }
  function annotate(m: Lesson) {
    resetLabels()
    if (m.i === 1) {
      for (const i of [0, 1]) {
        const x = (i - 0.5) * 4.1
        stamp(m.alt ? '49%' : '100%', x, 4.15, 0, 1.65)
        stamp(m.alt ? '48%' : '0%', x, -4.3, 1.3, 1.65)
      }
    } else if (m.i === 2) {
      m.names.forEach((name, i) => {
        const lit = m.connected[i]
        stamp(
          name,
          ((i % 4) - 1.5) * 2.28 + 0.21,
          (i < 4 ? 1.95 : -1.95) - 0.22 + (lit ? 0.28 : 0),
          1.45 + (lit ? 0.74 : 0),
          1.88,
          true,
          lit ? -0.13 : 0,
        )
      })
    } else if (m.i === 3) {
      m.values.forEach((v, i) => {
        const x = (i - 2.5) * 1.54
        stamp(String(v), x, -3.72 + (8 * v) / m.scale + 0.5, 0.9, 1.49)
      })
      stamp(String(m.scale), 3.85, 4.51, -0.72, 1.28)
    }
  }
  const key = new T.DirectionalLight('#fff6eb', 2.54)
  key.position.set(-5, 7, 6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 25 })
  key.shadow.normalBias = 0.018
  key.shadow.bias = -0.00023
  const rim = new T.DirectionalLight('#fff6ee', 1.56)
  rim.position.set(4, 2, -4)
  scene.add(group, key, rim, new T.HemisphereLight('#fff9ef', '#b7aaa7', 1.46))
  const shape = new RoundedBoxGeometry(1, 1, 1, 1, 0.046)
  const solid = new T.InstancedMesh(
    shape,
    new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.08 }),
    205,
  )
  const mark = new T.InstancedMesh(
    shape,
    new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.19 }),
    205,
  )
  for (const mesh of [solid, mark]) {
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
  }
  solid.castShadow = solid.receiveShadow = true
  let frame = 0,
    then = 0,
    elapsed = 0,
    alive = true,
    duration = 1,
    goal: Pose[] = [],
    start: Pose[] = [],
    current: Pose[] = []
  let width = 0,
    height = 0,
    mode = -1,
    rate = 1,
    slow = 0
  const tilt = new T.Vector2(),
    look = new T.Vector2()
  const old = new T.Quaternion(),
    dest = new T.Quaternion(),
    base = new T.Quaternion(),
    spin = new T.Quaternion()
  let k0 = 1,
    k1 = 1
  const temp = new T.Object3D(),
    edge = new T.Vector3(),
    ink = new T.Color(),
    dark = new T.Color('#2e2a28'),
    light = new T.Color('#fff7ee')
  const copy = (a: Pose): Pose => ({ p: a.p.clone(), q: a.q.clone(), s: a.s.clone(), c: a.c.clone() })
  function rest(a: Pose, j: number) {
    const b = copy(a)
    b.p.multiplyScalar(1.6).add(new T.Vector3(Math.sin(j) * 1.7, Math.cos(j) * 1.7, -1.6))
    b.q.multiply(new T.Quaternion().setFromAxisAngle(axis, 1.37))
    b.s.setScalar(0.0001)
    return b
  }
  function wake() {
    if (!frame && alive && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function change(m: Lesson) {
    const next = layout(m)
    duration = mode === m.i ? 0.8 : 1.14
    elapsed = 0
    const n = Math.max(current.length, next.length)
    start = Array.from({ length: n }, (_, j) => (current[j] ? copy(current[j]) : rest(next[j], j)))
    current = start.map(copy)
    goal = next
    const aim = view(m)
    old.copy(base)
    dest.copy(aim.q)
    k0 = group.scale.x
    k1 = aim.k
    mode = m.i
    annotate(m)
    canvas.dataset.chapter = String(mode + 1)
    canvas.dataset.view = m.alt ? 'alternate' : 'initial'
    wake()
  }
  let ends: Pose[] = []
  function draw(t: number) {
    frame = 0
    if (!alive || !width || !start.length || document.hidden) return
    const dt = Math.min(0.07, (t - then) / 1000 || 0.016)
    if (elapsed === 0) ends = start.map((a, j) => goal[j] || rest(a, j))
    if (dt > 0.044 && dt < 0.07 && ++slow === 11) {
      rate = 0.74
      size()
    }
    then = t
    elapsed = reduced.matches ? duration : Math.min(duration, elapsed + dt)
    const progress = elapsed / duration
    const ease = (n: number) => n * n * (3 - 2 * n)
    if (reduced.matches) tilt.set(0, 0)
    look.lerp(tilt, reduced.matches ? 1 : 1 - Math.exp(-dt * 8))
    spin.setFromEuler(
      new T.Euler(
        look.y * (mode === 0 ? 1.18 : 0.19),
        look.x * (mode === 0 ? 1.32 : 0.36),
        look.x * 0.043,
      ),
    )
    base.slerpQuaternions(old, dest, ease(progress))
    group.quaternion.copy(spin).multiply(base)
    group.scale.setScalar(T.MathUtils.lerp(k0, k1, ease(progress)))
    stamps.visible = progress > 0.74
    if (stamps.visible)
      for (const label of stamps.children) {
        ;(label as T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>).material.opacity = ease(
          (progress - 0.74) / 0.26,
        )
      }
    solid.count = mark.count = progress === 1 ? goal.length : current.length
    for (let j = 0; j < solid.count; j++) {
      const a = start[j],
        b = ends[j],
        v = current[j]
      const raw = T.MathUtils.clamp((progress - (0.22 * (j % 31)) / 30) / 0.78, 0, 1)
      const phase = ease(raw),
        lift = Math.sin(raw * Math.PI)
      v.p.lerpVectors(a.p, b.p, phase)
      v.p.z += lift * (0.18 + 0.32 * Math.cos(0.42 * j))
      v.q.slerpQuaternions(a.q, b.q, phase)
      v.s.lerpVectors(a.s, b.s, phase)
      v.c.lerpColors(a.c, b.c, phase)
      temp.position.copy(v.p)
      temp.quaternion.copy(v.q)
      temp.scale.copy(v.s)
      temp.updateMatrix()
      solid.setMatrixAt(j, temp.matrix)
      solid.setColorAt(j, v.c)
      // A printed registration stripe on the outward face of each sheet.
      edge.set(-v.s.x * 0.26, v.s.y * 0.32, v.s.z * 0.5).applyQuaternion(v.q)
      temp.position.add(edge)
      if (v.s.y < 0.18) temp.scale.setScalar(0.0001)
      else temp.scale.set(v.s.x * 0.272, v.s.y * 0.031, Math.min(0.008, v.s.z * 0.1))
      temp.updateMatrix()
      mark.setMatrixAt(j, temp.matrix)
      ink.copy(v.c).lerp(v.c.g > 0.45 ? dark : light, 0.76)
      mark.setColorAt(j, ink)
    }
    if (progress === 1) current.length = goal.length
    for (const mesh of [solid, mark]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
    r.render(scene, camera)
    canvas.dataset.ready = progress === 1 ? 'true' : 'drawing'
    if (progress < 1 || look.distanceTo(tilt) > 0.001) wake()
  }
  function size() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const scale =
      Math.min(devicePixelRatio, small ? 1.5 : 2, Math.sqrt(1450000 / (width * height))) * rate
    r.setSize(width * scale, height * scale, false)
    const u = Math.min(width / 10.5, height / 9.72)
    camera.right = (width / u) * 0.5
    camera.left = -camera.right
    camera.top = (height / u) * 0.5
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    wake()
  }
  function move(e: PointerEvent) {
    if (e.pointerType === 'touch' || reduced.matches) return
    tilt.set(e.offsetX / width - 0.5, e.offsetY / height - 0.5)
    wake()
  }
  function leave() {
    tilt.set(0, 0)
    wake()
  }
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('webglcontextlost', loss)
  document.addEventListener('visibilitychange', wake)
  const observer = new ResizeObserver(size)
  observer.observe(canvas)
  size()
  return {
    change,
    destroy() {
      alive = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', loss)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', wake)
      resetLabels()
      print.dispose()
      solid.dispose()
      mark.dispose()
      key.shadow.dispose()
      dispose(scene)
      r.dispose()
    },
  }
}
