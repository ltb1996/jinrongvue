import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { dispose, v } from '../space/studio'
import { stops } from './reading'
import { machine } from './machine'

export const steps = [
  '搜寻字段',
  '校准落足',
  '锁定原文',
  '牵引副本',
  '核对数值',
  '绘制图表',
  '返回待机',
  '沿图表反查',
  '读取数据点',
]
export interface Task {
  revision: number
  paused: boolean
  speed: number
  skip: boolean
  zoom: number
  spin?: number
  tilt?: number
  sleeping?: boolean
  idle?: boolean
  singleStep?: boolean
  lamps?: boolean
}
// Short inextensible line with the ends pinned to the claw and its cargo.
// Distance relaxation adapted from Sub Protocol Verlet-JS. See SPIDER-LICENSES.txt.
function thread() {
  const points = Array.from({ length: 13 }, () => v()),
    old = points.map(() => v())
  let fresh = true
  return (start: T.Vector3, end: T.Vector3, dt: number) => {
    const len = start.distanceTo(end) / 12 + 1.1
    points.forEach((p, i) => {
      if (fresh) {
        p.lerpVectors(start, end, i / 12)
        old[i].copy(p)
      }
      if (!i || i === 12) return
      const prev = p.clone()
      p.addScaledVector(p.clone().sub(old[i]), 0.92)
      p.y -= 280 * dt * dt
      old[i].copy(prev)
    })
    fresh = false
    for (let pass = 0; pass < 8; pass++) {
      points[0].copy(start)
      points[12].copy(end)
      for (let i = 1; i < 13; i++) {
        const n = points[i].clone().sub(points[i - 1])
        const m = Math.max(0.001, n.lengthSq())
        n.multiplyScalar(T.MathUtils.clamp((len * len - m) / m, -1, 1) * 0.29)
        if (i !== 12) points[i].add(n)
        if (i !== 1) points[i - 1].sub(n)
      }
    }
    return points
  }
}
export function hunt(
  canvas: HTMLCanvasElement,
  frame: HTMLElement,
  state: Task,
  report: (n: number) => void,
  fail: () => void,
  onRows?: (lines: number[]) => void,
) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) throw Error('No WebGL')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 2000)
  camera.position.z = 900
  const room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer),
    env = pm.fromScene(room, 0.032, 0.1, 70, { size: 128 })
  room.dispose()
  pm.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = 0.74
  const key = new T.DirectionalLight(0xfff6ed, 3.9),
    fill = new T.DirectionalLight(0xc7d5ff, 2.25)
  key.position.set(-4, 6, 7)
  fill.position.set(4, 2, 2)
  scene.add(key, fill)
  const rim = new T.DirectionalLight(0xff1626, 3.6)
  rim.position.set(2, -5, 1)
  scene.add(rim)
  const guided = frame.classList.contains('guided')
  const modest = (navigator.hardwareConcurrency || 8) <= 4
  let budget = modest ? 780000 : 1610000,
    slow = 0,
    fast = 0
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  key.castShadow = true
  key.shadow.mapSize.setScalar(modest ? 512 : 1024)
  key.shadow.normalBias = 0.25
  key.shadow.bias = -0.0004
  const plane = new T.Mesh(new T.PlaneGeometry(3600, 1900), new T.ShadowMaterial({ opacity: 0.55 }))
  plane.receiveShadow = true
  scene.add(plane, key.target)
  const shadow = key.shadow.camera
  Object.assign(shadow, { left: -230, right: 230, bottom: -230, top: 230, near: 1, far: 1500 })
  shadow.updateProjectionMatrix()
  const rig = machine(scene),
    { body, head, rear, feet } = rig
  const velocity = v(),
    goal = v()
  let w = 0,
    h = 0,
    phase = -1,
    revision = -1,
    elapsed = 0,
    time = 0,
    angle = 0.8,
    magnification = 1,
    prev = 0,
    raf = 0,
    alive = true
  let bounds = frame.getBoundingClientRect()
  const locate = (el: Element) => {
    const r = el.getBoundingClientRect()
    return v((r.left + r.right) * 0.5 - bounds.x, h - (r.top + r.bottom) * 0.5 + bounds.y)
  }
  function locateWord(el: HTMLElement) {
    const range = document.createRange()
    range.selectNodeContents(el)
    const r = Array.from(range.getClientRects()).at(-1) || el.getBoundingClientRect()
    return v(
      (el.dataset.record
        ? (r.left + r.right) / 2
        : el.dataset.side === 'right'
          ? r.left + 1
          : r.right - 1) - bounds.left,
      h - (el.dataset.record ? r.bottom - 2 : (r.top + r.bottom) * 0.5) + bounds.top,
    )
  }
  const dock = frame.querySelector('.dock')!,
    destination = frame.querySelector('.resultPort')!
  type Group = ReturnType<typeof measure>
  let batch: Group = [],
    all: Group = [],
    pending: Group[] = [],
    read: number[] = []
  let patrol = false,
    station = v(),
    facing = 0,
    crouch = 0,
    gaze = 0,
    cycle = 0
  const pointer = v()
  let attentive = false
  function notice(e: PointerEvent) {
    if (e.pointerType === 'touch' || state.zoom > 1.2) return
    const rect = frame.getBoundingClientRect()
    pointer.set(e.clientX - rect.left, h - e.clientY + rect.top, 0)
    attentive = true
  }
  function forget() {
    attentive = false
  }
  frame.addEventListener('pointermove', notice)
  frame.addEventListener('pointerleave', forget)
  const rigSize = () => Math.min(guided ? 1.48 : 1.65, h / 188, w / 445)
  function nextStop() {
    batch = pending.shift() || []
    if (!batch.length) return
    const k = rigSize()
    const minX = Math.min(...batch.map((b) => b.at.x)),
      maxX = Math.max(...batch.map((b) => b.at.x))
    const minY = Math.min(...batch.map((b) => b.at.y)),
      maxY = Math.max(...batch.map((b) => b.at.y))
    const above = minY < k * 63 && maxY + k * 46 < h
    const centerX = (minX + maxX) / 2
    station.set(
      T.MathUtils.clamp(centerX, k * 55, w - k * 55),
      above ? maxY + 35 * k : minY - (guided ? 37 : 28) * k,
      0,
    )
    // In the loan lesson, approach the end of a row from the clear aisle.
    // Keep the original reach for long groups and the separate field reader.
    if (guided && w > 830 && batch[0].el.closest('.loans') && !above) {
      const last = batch.at(-1)!.el
      if (!last.nextElementSibling && maxX - minX < 24 * k) {
        station.set(maxX + 52 * k, minY - 9 * k, 0)
      } else if (maxX - minX <= 96 * k) station.y = minY - 51 * k
    }
    facing = Math.atan2(station.x - centerX, (minY + maxY) / 2 - station.y)
  }
  function measure() {
    bounds = frame.getBoundingClientRect()
    const copies = frame.querySelectorAll<HTMLElement>('.cargo')
    const silk = frame.querySelectorAll<SVGPathElement>('.silk')
    return Array.from(frame.querySelectorAll<HTMLElement>('[data-hook]')).map((el, i) => ({
      el,
      copy: copies[i],
      line: silk[i],
      landing: el.dataset.record
        ? frame.querySelector<Element>(
            '[data-landing="' + el.dataset.record + '/' + el.dataset.hook + '"]',
          )
        : null,
      solver: thread(),
      at: locateWord(el),
      leg: -1,
      picked: false,
    }))
  }
  function reset() {
    frame.querySelector('.probe')?.classList.remove('touched')
    for (const { el, line, copy, landing } of all) {
      landing?.classList.remove('arrived')
      el.classList.remove('caught', 'taken')
      delete el.dataset.leg
      delete el.dataset.contact
      line?.removeAttribute('d')
      if (copy) copy.style.opacity = '0'
    }
    all = measure()
    patrol = frame.classList.contains('patrol')
    read = []
    pending = []
    onRows?.([])
    if (patrol) {
      const span = Math.min(rigSize() * 0.9, h / (window.innerWidth <= 880 ? 328 : 164))
      pending = stops(all, span * (guided ? 127 : 151))
      if (guided && frame.dataset.order === 'reverse') pending.reverse()
      nextStop()
    } else batch = all
    routes()
  }
  function setPhase(n: number) {
    elapsed = 0
    phase = n
    report(n)
    canvas.dataset.step = String(n)
    if (state.singleStep && n >= 4 && n <= 5) state.paused = true
  }
  function resize() {
    const width = frame.clientWidth,
      height = frame.clientHeight
    if (!width || !height) return
    w = width
    h = height
    frame.style.setProperty('--reach', Math.round(Math.min(1.65, h / 188, w / 445) * 131) + 'px')
    camera.right = w
    camera.top = h
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(w, h, Math.min(1.75, devicePixelRatio, Math.sqrt(budget / (w * h))))
    reset()
    body.position.copy(locate(dock))
    velocity.set(0, 0, 0)
    revision = -1
    wake()
  }
  function routes() {
    const home = locate(dock),
      port = locate(destination)
    frame.querySelectorAll<SVGPathElement>('.route').forEach((line, i) => {
      const at = all[i]?.at
      if (!at) return
      const y = h - home.y + (i - (all.length - 1) * 0.5) * (patrol ? 5 : 17)
      line.setAttribute(
        'd',
        'M' +
          (at.x + 6) +
          ',' +
          (h - at.y) +
          ' C' +
          home.x +
          ',' +
          (h - at.y) +
          ' ' +
          home.x +
          ',' +
          y +
          ' ' +
          home.x +
          ',' +
          y +
          ' S' +
          (port.x - 30) +
          ',' +
          (h - port.y) +
          ' ' +
          port.x +
          ',' +
          (h - port.y),
      )
    })
  }
  const observer = new ResizeObserver(resize)
  observer.observe(frame)
  function wake() {
    if (!raf && alive && !document.hidden) raf = requestAnimationFrame(draw)
  }
  function draw(stamp: number) {
    raf = 0
    if (!alive || document.hidden || !w || state.sleeping) return
    if (revision !== state.revision) {
      revision = state.revision
      reset()
      setPhase(state.skip || state.idle ? 6 : frame.querySelector('.probe') ? 7 : 0)
    }
    if (state.skip && phase !== 6) {
      reset()
      setPhase(6)
    }
    const paused = state.paused || state.skip
    if (!paused && phase === 6 && state.zoom <= 1.2 && stamp - prev < 38) {
      wake()
      return
    }
    const interval = stamp - prev
    if (!paused && phase < 6 && interval > 0 && interval < 200) {
      slow = interval > 39 ? slow + 1 : Math.max(0, slow - 2)
      fast = interval < 21 ? fast + 1 : 0
      if (slow >= 24 || fast > 220) {
        budget = slow >= 24 ? Math.max(540000, budget * 0.72) : Math.min(1610000, budget * 1.24)
        renderer.setDrawingBufferSize(w, h, Math.min(1.75, devicePixelRatio, Math.sqrt(budget / (w * h))))
        slow = fast = 0
      }
    }
    const raw = Math.min(0.05, interval * 0.001 || 0.016)
    prev = stamp
    const dt = paused ? 0 : raw * state.speed
    if (state.skip) {
      body.position.copy(locate(dock))
      velocity.set(0, 0, 0)
    }
    elapsed += dt
    time += dt
    const home = locate(dock),
      port = locate(destination)
    const size = rigSize()
    const paired = frame.classList.contains('paired')
    const compact = frame.classList.contains('mini')
    const narrow = window.innerWidth <= 880 && !compact
    const zoom =
      guided && phase === 6
        ? Math.min(1.11, Math.max(0.69, w / 1060), (h * 0.38) / (size * 170))
        : patrol
          ? 0.9
          : phase === 6 && (!paired || !narrow)
            ? 1.12
            : 1
    magnification += (zoom - magnification) * (1 - Math.exp(-dt * 6))
    const k = Math.min(size * magnification, h / (narrow ? 328 : 164), w / (paired && narrow ? 430 : 365))
    const center = batch.reduce((p, b) => p.add(b.at), v()).multiplyScalar(1 / Math.max(batch.length, 1))
    const hunting = phase === 1 || phase === 2
    const collecting = patrol && pending.length > 0
    goal.copy(home)
    if (patrol && hunting) goal.copy(station)
    else if (hunting) {
      const right = batch.find((b) => b.el.dataset.side === 'right')
      goal.set(right ? right.at.x - 1 - size * 65.5 : center.x + size * 68, center.y, 0)
    }
    if (phase === 3 || phase === 4) {
      goal.lerp(port, narrow ? 0.38 : 0.24)
      if (collecting || (guided && phase === 3)) goal.copy(station)
      if (guided && phase === 4) goal.copy(home)
      if (phase === 3 && elapsed < 0.29) goal.lerp(body.position, 1 - Math.pow(elapsed / 0.29, 2))
    }
    if (phase === 0 && !(narrow && paired)) goal.x -= size * 19 * (1 - Math.cos(elapsed * 4))
    const pin = phase >= 7 ? frame.querySelector('.probe') : null
    const point = pin ? locate(pin) : null
    if (point) goal.copy(point).add(v(guided && point.x < k * 105 ? k * 49 : -k * 62, k * 12, 0))
    else if (phase >= 7) setPhase(0)
    // Let the optics lead before shifting weight. Stay in the clear aisle while reading.
    const curious = phase === 6 && attentive && !state.skip && !narrow && !compact && state.zoom <= 1.2
    const interest = pointer.clone().sub(home)
    if (curious)
      goal.add(
        interest
          .clone()
          .multiplyScalar(0.23)
          .clampLength(0, 28 * k),
      )
    const drift = goal.clone().sub(body.position).setZ(0)
    const forward =
      patrol && (hunting || (phase === 3 && collecting))
        ? phase === 1 && drift.length() > k * 57
          ? Math.atan2(-drift.x, drift.y)
          : facing
        : phase >= 7
          ? -1.58
          : phase === 3 || phase === 4
            ? -1.46
            : phase === 6
              ? curious && interest.length() > k * 11
                ? Math.atan2(-interest.x, interest.y)
                : 0.62
              : paired
                ? 0.04
                : 1.56
    const turn = Math.atan2(Math.sin(forward - angle), Math.cos(forward - angle))
    angle += turn * (1 - Math.exp(-dt * (guided ? 10 : 6)))
    const stride = velocity.length()
    const range = drift.length()
    const accel = drift
      .multiplyScalar(guided ? 12 : 8.6)
      .clampLength(0, k * (guided ? 490 : 265) * (1 - 0.33 * Math.min(1, Math.abs(turn))))
    velocity.lerp(accel, 1 - Math.exp(-dt * 12))
    body.position.addScaledVector(velocity, dt)
    cycle += dt * (5.4 + 2.7 * Math.min(1, stride / (k * 220)))
    const gait = Math.sin(cycle * Math.PI)
    const grip = phase === 2 || phase === 8
    crouch += ((grip ? 1 : 0) - crouch) * (1 - Math.exp(-dt * (grip ? 12 : 7)))
    const look =
      T.MathUtils.clamp(turn * 0.83, -0.52, 0.52) +
      (grip ? 0.03 : curious ? 0.06 : 0.24) * Math.sin(time * 4.7)
    gaze += (look - gaze) * (1 - Math.exp(-dt * 18))
    body.position.z =
      k * (16 + Math.sin(time * 3) * 0.75 + Math.min(1, stride / 100) * gait * 1.9 - 3.6 * crouch)
    body.rotation.set(
      0.1 + 0.09 * Math.sin(time * 2) - 0.18 * crouch,
      0.074 * gait * Math.min(stride / 140, 1),
      angle,
      'ZXY',
    )
    body.scale.setScalar(k)
    head.rotation.z = gaze
    rear.rotation.z = -turn * 0.13 + 0.044 * Math.cos(time * 2)
    body.updateMatrixWorld(true)
    if (phase === 0 && elapsed > 0.5) setPhase(1)
    if (
      phase === 1 &&
      goal.distanceTo(body.position) < k * 24 &&
      stride < 70 &&
      (!patrol || Math.abs(turn) < 0.38)
    ) {
      // Minimum total travel for the entire group, reserving support feet.
      const neutral = feet.map((f) =>
        f.rest.clone().multiplyScalar(k).applyQuaternion(body.quaternion).add(body.position),
      )
      const memo = new Map<number, { cost: number; legs: number[] }>()
      function assign(j: number, mask: number): { cost: number; legs: number[] } {
        if (j === batch.length) {
          // Keep a diagonal brace under the centre of mass during a six-point lift.
          if (paired && batch.length === 6) {
            const support = [0, 1, 2, 3].some((i) => !(mask & (1 << i)) && !(mask & (1 << (7 - i))))
            if (!support) return { cost: Infinity, legs: [] }
          }
          return { cost: 0, legs: [] }
        }
        const saved = memo.get(mask)
        if (saved) return saved
        let best: { cost: number; legs: number[] } = { cost: Infinity, legs: [] }
        for (let i = 0; i < 8; i++) {
          if (mask & (1 << i)) continue
          const next = assign(j + 1, mask | (1 << i))
          const cost = neutral[i].distanceToSquared(batch[j].at) + next.cost
          if (cost < best.cost) best = { cost, legs: [i, ...next.legs] }
        }
        memo.set(mask, best)
        return best
      }
      const { legs } = assign(0, 0)
      batch.forEach((b, i) => (b.leg = legs[i]))
      setPhase(2)
    }
    if (phase === 7 && range < k * 18 && stride < 75) setPhase(8)
    const results = feet.map((foot, i) => {
      const index = batch.findIndex((b) => b.leg === i),
        b = batch[index]
      const reach =
        b && ((phase === 2 && elapsed >= index * 0.092) || (phase === 3 && elapsed < index * 0.043))
      const permit = (Math.floor(cycle) + (i % 4) + (i >= 4 ? 1 : 0)) % 2 === 0
      if (phase === 8 && point && i === 1) return foot.step(dt, point, 12, true, velocity, k)
      return foot.step(dt, reach ? b.at : undefined, reach ? index : -1, permit, velocity, k)
    })
    if (phase === 8 && pin && results[1].hit) {
      pin.classList.add('touched')
      if (elapsed > 1.24) setPhase(1)
    }
    if (phase === 2) {
      bounds = frame.getBoundingClientRect()
      for (const b of batch) b.at.copy(locateWord(b.el))
      for (const b of batch)
        if (results[b.leg]?.hit && !b.picked) {
          b.picked = true
          b.el.classList.add('caught')
          b.el.dataset.leg = String(b.leg + 1)
          const tip = results[b.leg].pos
          b.el.dataset.contact = [tip.x, h - tip.y].join(',')
        }
      if (
        batch.length &&
        batch.every((b) => b.picked) &&
        elapsed > (guided ? 0.82 : patrol ? 1.08 : 1.62)
      ) {
        if (state.singleStep) state.paused = true
        setPhase(3)
      }
    }
    if (
      phase === 2 &&
      frame.classList.contains('halt') &&
      batch.every((b) => b.picked) &&
      elapsed > 1.15
    ) {
      state.paused = true
    }
    if (phase === 3 || phase === 4) {
      const progress =
        phase === 4
          ? 1
          : Math.min(
              1,
              elapsed / (guided ? 0.84 : patrol ? (narrow ? 0.89 : 1.24) : compact ? 0.9 : 1.62),
            )
      batch.forEach(({ el, at, copy, line, solver, leg, landing }, i) => {
        const claw = results[leg]?.pos || body.position
        const q = Math.max(
          0,
          Math.min(
            1,
            patrol ? progress * (1 + 0.18 * (batch.length - 1)) - i * 0.18 : progress * 1.61 - i * 0.116,
          ),
        )
        // Match the actual SVG scale, including viewBox padding and signed zero.
        const target = landing ? locate(landing) : port
        const p = at.clone().lerp(target, q * q * (3 - 2 * q))
        const lane = (batch.length - 1) * 0.5 - i
        const lift = Math.sin(q * Math.PI)
        if (landing) {
          const tug = Math.sin(q * Math.PI * 2) * (1 - q) * 0.34
          p.x += tug * (claw.x - at.x) + (narrow ? lift * lane * 39 : 0)
          p.y += tug * (claw.y - at.y) + lift * (narrow ? 25 : 24 + lane * Math.min(52, h * 0.115))
          landing.classList.toggle('arrived', q > 0.88 && phase === 3 && progress < 1)
        } else p.y += lift * lane * (compact ? 14 : narrow ? 18 : 44)
        if (paired && !narrow) {
          p.x -= Math.sin(q * Math.PI) * (el.dataset.side === 'right' ? 8 : 104)
          p.y += Math.sin(q * Math.PI) * (el.dataset.side === 'right' ? -5 : 5)
        }
        if (guided) {
          const snap = Math.sin(Math.min(1, q * 2.4) * Math.PI)
          p.lerp(claw, snap * 0.18)
          p.y += lane * snap * (narrow ? 24 : 43)
          p.x += snap * (i % 2 ? 20 : -20)
          p.x = T.MathUtils.clamp(p.x, Math.min(w * 0.26, 80), w - Math.min(w * 0.26, 80))
          p.y = T.MathUtils.clamp(p.y, 25, h - 25)
        }
        copy.style.transform =
          'translate(' +
          p.x +
          'px,' +
          (h - p.y) +
          'px) translate(-50%,-50%) rotate(' +
          lift * (guided ? (i % 2 ? -1 : 1) * (9 + 27 * Math.cos(q * 4.1 + leg)) : i % 2 ? 7 : -6) +
          'deg) scale(' +
          (guided ? 1 + lift * (narrow ? 0.18 : 0.62) : 1) +
          ')'
        copy.style.opacity = String(Math.min(1, q * 13, (1 - q) * (landing ? 9 : 5)))
        if (q > 0.98) {
          line.removeAttribute('d')
          el.classList.remove('caught')
          if (patrol) el.classList.add('taken')
        } else if (dt)
          line.setAttribute(
            'd',
            'M' +
              solver(claw, p, dt)
                .map((pt) => pt.x + ',' + (h - pt.y))
                .join(' L'),
          )
      })
      if (phase === 3 && progress >= 1) {
        const record = batch[0]?.el.dataset.record
        if (record && pending[0]?.[0]?.el.dataset.record !== record) {
          read.push(Number(record))
          onRows?.(read.slice())
        }
        if (collecting) {
          nextStop()
          setPhase(1)
        } else setPhase(4)
      } else if (phase === 4 && elapsed > 0.5) setPhase(5)
    }
    if (phase === 5 && elapsed > 0.9) setPhase(6)
    rig.light(
      phase,
      time,
      batch.filter((b) => b.picked && phase <= 3).map((b) => b.leg),
      state.lamps,
    )
    rim.intensity = state.lamps === false ? 0 : phase === 2 ? 6 : 3.3
    key.target.position.copy(body.position)
    key.position.copy(body.position).add(v(-220, 340, 740))
    plane.position.set(w / 2, h / 2, -1)
    canvas.style.visibility = state.skip ? 'hidden' : 'visible'
    // Inspect the moving rig with its own orthographic framing. DOM/IK stay in page coordinates.
    if (state.zoom > 1.2 && !state.skip) {
      const spin = state.spin || 0,
        tilt = state.tilt ?? 0.76
      const x = body.position.x,
        y = body.position.y
      camera.left = -w / 2
      camera.right = w / 2
      camera.bottom = -h / 2
      camera.top = h / 2
      camera.zoom = Math.min(w, h) / (k * 164)
      camera.position.set(
        x + 900 * Math.sin(tilt) * Math.sin(spin),
        y - 900 * Math.sin(tilt) * Math.cos(spin),
        900 * Math.cos(tilt) + 20 * k,
      )
      camera.up.set(-Math.sin(spin) * Math.cos(tilt), Math.cos(spin) * Math.cos(tilt), Math.sin(tilt))
      camera.lookAt(x, y, 20 * k)
    } else {
      camera.left = 0
      camera.bottom = 0
      camera.right = w
      camera.top = h
      camera.zoom = 1
      camera.position.set(0, 0, 900)
      camera.up.set(0, 1, 0)
      camera.quaternion.identity()
    }
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    canvas.dataset.ready = 'true'
    if (!paused) wake()
  }
  canvas.addEventListener('webglcontextlost', fail)
  document.addEventListener('visibilitychange', wake)
  resize()
  return {
    wake,
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      observer.disconnect()
      frame.removeEventListener('pointermove', notice)
      frame.removeEventListener('pointerleave', forget)
      document.removeEventListener('visibilitychange', wake)
      canvas.removeEventListener('webglcontextlost', fail)
      dispose(scene)
      key.shadow.dispose()
      env.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
