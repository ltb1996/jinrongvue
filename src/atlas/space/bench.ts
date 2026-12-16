import * as T from 'three'
import { studio, ease, v, place, finish } from './studio'
import { showroom } from './showroom'
import { instrument } from './instruments'
import type { Specimen } from '../lab/lessons'

export interface CameraState {
  yaw: number
  pitch: number
  zoom: number
  split: boolean
  focus: number
}
export function bench(
  canvas: HTMLCanvasElement,
  view: CameraState,
  get: () => Specimen,
  loss: () => void,
) {
  const app = studio(canvas, loss),
    { scene, camera } = app
  const root = new T.Group(),
    cast = new T.Raycaster(),
    kind = get().kind
  scene.add(root)
  const { parts, refresh, markers } = instrument(root, kind)
  const lightRoom = showroom(root, kind)
  const order =
    kind === 1
      ? [
          [0, 1],
          [0, 2],
          [1, 3],
          [2, 4],
        ]
      : kind === 3 || kind === 6
        ? []
        : kind === 2
          ? [
              [0, 1],
              [1, 0],
              [0, 2],
              [2, 0],
            ]
          : [
              [0, 1],
              [1, 2],
              [2, 0],
            ]
  const beam = new T.MeshBasicMaterial({ color: '#58fadd' }),
    broken = new T.MeshBasicMaterial({ color: '#fc866a' })
  const paths = order.map(([a, b], i) => {
    const path = new T.CubicBezierCurve3(v(), v(), v(), v())
    const pipe = place(root, new T.TubeGeometry(path, 42, 0.038, 7, false), finish('#6986d6', 0.65, 0.28))
    const packet = place(root, new T.SphereGeometry(0.103, 18, 14), beam)
    return { a, b, i, path, pipe, packet, from: v(10), to: v(10) }
  })
  const focus = v(),
    target = v(),
    eye = v(),
    look = v()
  let separation = 0,
    zoom = 1,
    turn = 0,
    pitch = 0,
    pos = -1,
    spin = 0,
    activity = 0,
    motion = false
  let prev: Specimen | undefined
  const cold = new T.Color('#000000'),
    hot = new T.Color('#2355a7'),
    alert = new T.Color('#c0311e')
  function draw(dt: number, _time: number, still: boolean) {
    const a = get(),
      d = still ? 1 : ease(8, dt),
      n = still ? 1 : ease(13, dt)
    if (prev !== a) {
      motion = !!prev && prev.topic === a.topic && prev.pulse !== a.pulse
      refresh(a)
      activity = 1
      prev = a
    }
    activity = still ? 0 : Math.max(0, activity - dt * 0.92)
    if (motion) spin += activity * dt * 5
    turn += (view.yaw - turn) * n
    pitch += (view.pitch - pitch) * n
    zoom += (view.zoom - zoom) * n
    separation += (+view.split - separation) * d
    const index = view.focus < 0 ? -1 : parts.findIndex((p) => p.body.userData.pick === view.focus)
    focus.set(0, 0, 0)
    parts.forEach(({ body, wheel, light, normal, open }, i) => {
      const next = v().lerpVectors(normal, open, separation)
      if (kind === 2 && a.topic > 0) {
        const layout =
          a.topic === 1
            ? v((i - 1) * 1.79, (1 - i) * 0.72, 0.14)
            : [v(-1.64, 0.38, -0.3), v(0, -0.58, 0.75), v(1.67, 0.51, -0.28)][i]
        next.lerp(layout, 0.64 + separation * 0.36)
      }
      body.position.lerp(next, kind === 2 ? d : 1)
      const k = body.userData.pick
      if (index === i)
        focus.copy(body.position).multiplyScalar(view.zoom > 1.25 ? 0.84 : kind === 3 ? 0.15 : 0.24)
      const active = k === a.active
      light.emissive.lerp(a.broken && k === 2 ? alert : active ? hot : cold, d)
      if (kind === 2 || kind === 4) wheel.rotation.y = (i % 2 ? 1 : -1) * spin
      if (kind === 6) wheel.position.z = 0.78 * separation
      if (kind === 5) wheel.rotation.x = (i % 2 ? 1 : -1) * spin
      if (kind === 1)
        body.position.z += 0.18 * activity * Math.sin(activity * Math.PI) * (active ? 1.5 : 0.45)
    })
    const dir = kind === 6 ? -0.2 : kind === 5 ? 0.59 : kind === 3 ? -0.51 : -0.24
    const angle = dir + turn + (a.topic - (parts.length - 1) / 2) * (kind === 3 ? 0.26 : 0.084)
    const elev = (kind === 2 ? 0.48 : kind === 3 ? 0.26 : 0.18) + pitch
    lightRoom(angle, elev, activity)
    const radius =
      (((kind === 3 ? 9.1 : 8.65) + separation * 1.8) / Math.min(1.1, camera.aspect) / zoom) *
      (camera.aspect > 1.65 ? 0.86 : camera.aspect < 0.72 ? 1.12 : 1)
    target
      .set(Math.sin(angle) * Math.cos(elev), Math.sin(elev), Math.cos(angle) * Math.cos(elev))
      .multiplyScalar(radius)
    if (pos < 0) {
      eye.copy(target).multiplyScalar(still ? 1 : 1.36)
      look.copy(focus)
      pos = 0
    }
    eye.lerp(target, n)
    look.lerp(focus, d)
    camera.position.copy(eye).add(look)
    camera.lookAt(look)
    camera.updateMatrixWorld()
    // Keep captions large enough to read in the compact bench. Anchor them
    // in 3D and pull the bottom row inside the frame, above the tool strip.
    const height = canvas.clientHeight,
      width = canvas.clientWidth
    const labels: { label: T.Object3D; ndc: T.Vector3; half: number; ry: number }[] = []
    for (const p of parts) {
      const label = p.body.getObjectByName('readout') as T.Mesh<T.PlaneGeometry>
      label.quaternion.copy(camera.quaternion)
      label.position.copy(label.userData.anchor)
      const ndc = label.getWorldPosition(v()).applyMatrix4(camera.matrixWorldInverse)
      const pixels = (-height * camera.projectionMatrix.elements[5] * p.body.scale.y) / (2 * ndc.z)
      const { width: w, height: h } = label.geometry.parameters
      const tight = kind === 6
      const worldWidth = w * pixels
      if (worldWidth <= 0) continue
      const sx = Math.max(1, (tight ? 30 : 60) / worldWidth)
      const sy = Math.max(tight ? 1.57 : 1, (tight ? 17 : 19) / (h * pixels))
      label.scale.set(sx, sy, 1)
      ndc.applyMatrix4(camera.projectionMatrix)
      const margin = 1 - (sy * h * pixels + 4) / height
      if (Math.abs(ndc.y) > 1.18 || Math.abs(ndc.x) > 1.06 || margin <= 0) continue
      ndc.y = T.MathUtils.clamp(ndc.y, -margin, margin)
      labels.push({ label, ndc, half: (sx * worldWidth + 3) / width, ry: 1 - margin })
    }
    // Separating projected bounds also keeps the raycast targets distinct.
    labels.sort((a, b) => a.ndc.x - b.ndc.x)
    for (let k = 0; k < 12; k++) {
      let moved = false
      for (let i = 0; i < labels.length; i++) {
        const a = labels[i]
        a.ndc.x = T.MathUtils.clamp(a.ndc.x, a.half - 1, 1 - a.half)
        for (let j = i + 1; j < labels.length; j++) {
          const b = labels[j]
          if (Math.abs(a.ndc.y - b.ndc.y) >= a.ry + b.ry) continue
          const overlap = a.half + b.half + a.ndc.x - b.ndc.x
          if (overlap <= 0.0005) continue
          a.ndc.x -= overlap * 0.5
          b.ndc.x += overlap * 0.5
          moved = true
        }
      }
      if (!moved) break
    }
    for (const { label, ndc } of labels)
      label.position.copy(label.parent!.worldToLocal(ndc.unproject(camera)))
    for (const { a: start, b, i, pipe, packet, path, from, to } of paths) {
      const chain = kind === 2 && a.topic > 0
      const left = parts[chain && i === 2 ? 1 : start].body.position,
        right = parts[b].body.position
      const cut =
        a.broken && ((kind === 1 && b === 2) || (kind === 4 && i === 1) || (kind === 2 && i === 0))
      if (from.distanceToSquared(left) + to.distanceToSquared(right) > 0.00001) {
        from.copy(left)
        to.copy(right)
        path.v0.copy(left)
        path.v3.copy(right)
        path.v1.lerpVectors(left, right, 0.33)
        path.v2.lerpVectors(left, right, 0.67)
        if (kind === 1) {
          path.v1.x = right.x
          path.v1.y = left.y
          path.v2.x = right.x
        }
        if (kind === 2) {
          path.v1.z += i % 2 ? 2 : -2
          path.v2.z += i % 2 ? 2 : -2
        }
        if ((kind === 5 || kind === 4) && i === 2) {
          path.v1.y += 1.93
          path.v2.y += 1.93
        }
        path.updateArcLengths()
        pipe.geometry.dispose()
        pipe.geometry = new T.TubeGeometry(path, 42, 0.037, 7, false)
      }
      pipe.visible = !cut
      packet.material = cut || (kind === 5 && a.broken && i === 2) ? broken : beam
      packet.visible = kind !== 2 || a.active === start || a.active === b
      const travel = (1 - activity) * 3
      const u = kind === 4 || kind === 5 ? Math.min(1, Math.max(0, travel - i)) : 1 - activity
      if (kind === 4 || kind === 5)
        packet.visible =
          motion &&
          (kind === 5 ? !a.tags[2].includes('就绪') : a.broken || !a.tags[2].includes('待生成')) &&
          (still ? i === 1 : travel >= i && travel < i + 1 && (!a.broken || kind === 5 || i !== 2))
      if (kind === 1) packet.visible = motion && !cut && activity > 0 && (i < 2 || a.topic > 2)
      if (kind === 2) {
        if (a.topic === 0)
          packet.visible =
            a.loopStep === 1
              ? i === 0 || i === 2
              : a.loopStep === 3
                ? i === 1
                : a.loopStep === 4
                  ? i === 3
                  : false
        if (a.topic === 1) {
          pipe.visible = (i === 0 || i === 2) && !a.broken
          packet.visible = i === 0 && !a.broken
        }
        if (a.topic === 2) {
          pipe.visible = i === 0 || i === 2
          packet.visible = i === 2
        }
        packet.visible = packet.visible && motion && activity > 0
      }
      path.getPoint(cut ? u * 0.43 : u, packet.position)
    }
    return (
      !still &&
      (activity > 0 ||
        eye.distanceToSquared(target) > 0.000005 ||
        Math.abs(zoom - view.zoom) +
          Math.abs(turn - view.yaw) +
          Math.abs(pitch - view.pitch) +
          Math.abs(+view.split - separation) >
          0.001 ||
        look.distanceToSquared(focus) > 0.00001)
    )
  }
  function pick(x: number, y: number) {
    const r = canvas.getBoundingClientRect()
    cast.setFromCamera(
      new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
      camera,
    )
    const hits = cast.intersectObjects(
      parts.map((p) => p.body),
      true,
    )
    const spot = hits.find((h) => h.object.userData.pick >= 10)
    const nameplate = hits.find((h) => h.object.name === 'readout')
    let node: T.Object3D | null = (spot ?? nameplate ?? hits[0])?.object
    while (node) {
      if (node.userData.pick !== undefined) return Number(node.userData.pick)
      node = node.parent
    }
    return -1
  }
  function ordinate(x: number, y: number, day: number) {
    const pt = markers[day]
    if (!pt) return
    const r = canvas.getBoundingClientRect()
    cast.setFromCamera(
      new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
      camera,
    )
    const local = pt.getWorldPosition(v())
    const p = cast.ray.intersectPlane(new T.Plane(v(0, 0, 1), -local.z), v())
    if (!p || Math.abs(cast.ray.direction.z) < 0.1) return
    return Math.min(
      300,
      Math.max(1, Math.round(((p.y - local.y + pt.position.y + 0.92) / 1.84) * get().limit)),
    )
  }
  function hover(x: number, y: number) {
    const hit = pick(x, y)
    canvas.style.cursor = hit < 0 ? 'grab' : hit >= 10 ? 'ns-resize' : 'pointer'
    return hit
  }
  app.start(draw)
  return {
    pick,
    hover,
    ordinate,
    wake: app.wake,
    destroy() {
      app.destroy()
      beam.dispose()
      broken.dispose()
    },
  }
}
