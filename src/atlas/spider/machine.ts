import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { place, v } from '../space/studio'

// Analytic twoBoneKnee from Majid Manzarpour's Procedural Spider (MIT).
// Keep the preferred bend independent of the plane under each planted claw.
function knee(root: T.Vector3, target: T.Vector3, l1: number, l2: number, pole: T.Vector3) {
  const d = target.clone().sub(root)
  const len = T.MathUtils.clamp(d.length(), 0.001, l1 + l2 - 0.001)
  d.normalize()
  const bend = pole.clone().addScaledVector(d, -pole.dot(d))
  if (bend.lengthSq() < 1e-6) bend.set(0, 1, 0).addScaledVector(d, -d.y)
  bend.normalize()
  const a = Math.acos(T.MathUtils.clamp((l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), -1, 1))
  return root
    .clone()
    .addScaledVector(d, Math.cos(a) * l1)
    .addScaledVector(bend, Math.sin(a) * l1)
}
const axis = v(0, 1, 0),
  up = v(0, 0, 1)
function span(m: T.Object3D, a: T.Vector3, b: T.Vector3) {
  const d = b.clone().sub(a)
  m.position.lerpVectors(a, b, 0.5)
  m.scale.y = d.length()
  m.quaternion.setFromUnitVectors(axis, d.normalize())
}
function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
export function machine(stage: T.Scene) {
  const metal = (color: string, roughness: number, metalness = 0.78) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const graphite = metal('#27252a', 0.3),
    ceramic = metal('#686870', 0.24, 0.61),
    rubber = metal('#0e0a0e', 0.71, 0.14),
    brass = metal('#cc1428', 0.25, 0.54),
    silver = metal('#dedee3', 0.24, 0.85),
    inset = metal('#454449', 0.31),
    glass = new T.MeshPhysicalMaterial({
      color: '#b4091a',
      roughness: 0.13,
      metalness: 0.3,
      clearcoat: 1,
    })
  const diode = metal('#e90e23', 0.25, 0.32)
  const emitters = Array.from({ length: 8 }, () => diode.clone())
  for (const led of [diode, glass, ...emitters]) led.emissive.set('#ff071b')
  type Mat = T.MeshStandardMaterial
  const block = (
    p: T.Object3D,
    m: Mat,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.65,
  ) => place(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  function axle(p: T.Object3D, m: Mat, x: number, y: number, z: number, r: number, d: number, n = 16) {
    const obj = place(p, new T.CylinderGeometry(r, r, d, n), m, x, y, z)
    obj.rotation.x = Math.PI / 2
    return obj
  }
  function wire(parent: T.Object3D, m: Mat, r: number, pts: number[][]) {
    place(
      parent,
      new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z]) => v(x, y, z))), 22, r, 6),
      m,
      0,
      0,
      0,
    )
  }
  // Machined octagonal profiles lofted along the spar. Ends are narrow clevises.
  function shell(p: T.Object3D, m: Mat, sections: number[][]) {
    const points: number[] = [],
      indices: number[] = []
    sections.forEach(([y, w, d, z], k) => {
      for (const [i, [a, b]] of [
        [0.64, 1],
        [-0.64, 1],
        [-1, 0.48],
        [-1, -0.48],
        [-0.62, -1],
        [0.62, -1],
        [1, -0.48],
        [1, 0.48],
      ].entries()) {
        points.push(w * a, y, z + b * d)
        if (k) {
          const l = k * 8 + i,
            r = k * 8 + ((i + 1) % 8)
          indices.push(l - 8, r - 8, l, l, r - 8, r)
        }
      }
    })
    const n = points.length / 3
    for (let i = 1; i < 7; i++) indices.push(0, i + 1, i, n - 8, n - 8 + i, n - 7 + i)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setIndex(indices.reverse())
    const facets = geo.toNonIndexed()
    facets.computeVertexNormals()
    geo.dispose()
    return place(p, facets, m, 0, 0, 0)
  }
  const body = group(stage),
    head = group(body, 0, 13, 2),
    rear = group(body, 0, -9, 1)
  block(body, graphite, 0, 0, 0, 23, 34, 11, 4)
  shell(body, ceramic, [
    [-13, 6, 1, 5],
    [-7, 11, 4, 5],
    [7, 10, 5, 5],
    [13, 6, 2, 5],
  ])
  // Split dorsal carapace over a recessed heat exchanger.
  for (const s of [-1, 1]) {
    const blade = group(rear, s * 7.9, -11, 8.2)
    blade.rotation.z = -s * 0.13
    shell(blade, graphite, [
      [-17, 0.2, 0.5, -5],
      [-9, 3.35, 1.6, 0.3],
      [2, 4, 2, 2],
      [7, 2, 1, 0.3],
    ])
    shell(blade, diode, [
      [-14, 0.18, 0.2, -2.7],
      [-7, 0.76, 0.32, 2.6],
      [1, 1.05, 0.3, 4.1],
      [5, 0.28, 0.2, 2.2],
    ])
    for (let i = 0; i < 3; i++) {
      axle(head, rubber, s * (6.1 + i * 0.9), 7 - i * 2.45, 5, 1.37, 1, 12)
      axle(head, diode, s * (6.1 + i * 0.9), 7 - i * 2.45, 5.68, 1.04 - i * 0.13, 0.62, 12)
    }
    const cover = group(rear, 5.9 * s, -11, -1)
    cover.rotation.y = 0.23 * s
    shell(cover, graphite, [
      [-16, 1, 1, 1],
      [-12, 4, 4, 2],
      [-3, 6, 6, 2],
      [6, 5.5, 7, 2],
      [11, 3, 3, 1],
    ])
    const guard = group(cover, s * 0.8, 0, 0)
    shell(guard, ceramic, [
      [-13, 1, 0.3, 5],
      [-7, 3.5, 1, 8],
      [4, 4, 1.2, 9],
      [8, 2.7, 0.7, 8],
    ])
    wire(body, brass, 0.6, [
      [s * 10, 9, 3],
      [s * 12, 1, 6],
      [s * 11, -10, 6],
      [s * 8, -18, 4],
    ])
    block(head, inset, s * 7.7, 3, 1, 4, 9, 6, 1.3)
    block(head, brass, s * 6.2, 8, 1, 1.55, 5, 1)
    for (const y of [-7, 6]) axle(body, graphite, s * 6.5, y, 9.7, 1, 0.58, 6)
  }
  for (let i = 0; i < 6; i++) block(rear, inset, 0, -6 - i * 2.9, 7.45, 5.6 - i * 0.39, 1.24, 1.8, 0.2)
  block(body, rubber, 0, 0, 10.04, 6, 17, 1.4)
  for (const side of [-1, 1]) {
    const spar = group(body, side * 7.8, 0, 9.8)
    shell(spar, graphite, [
      [-8, 0.8, 0.4, -1],
      [-5, 1.68, 0.8, 0.23],
      [2, 1.78, 1.15, 0.2],
      [8, 1.32, 0.4, -0.65],
    ])
    for (const y of [-4, -1.7, 0.6, 2.9]) block(spar, silver, 0, y, 1.3, 2.8, 0.43, 0.48, 0.1)
    wire(body, brass, 0.29, [
      [side * 4, 8, 9],
      [side * 4.6, 6, 11],
      [side * 4.7, -5, 10],
      [side * 7.7, -10, 8],
    ])
    wire(rear, brass, 0.37, [
      [side * 3, 3, 3],
      [side * 3.5, -4, 9],
      [side * 3, -15, 9],
      [side * 3.6, -21, 6],
    ])
    for (let j = 0; j < 4; j++)
      block(rear, graphite, side * 7, -8 - 1.48 * j, 9.8 - j * 0.21, 4.2, 0.72, 1.6, 0.14).rotation.z =
        side * 0.42
    for (let j = 0; j < 3; j++) axle(rear, inset, side * 7, -15 - 1.7 * j, 8 - j * 0.38, 0.54, 0.7, 8)
  }

  for (let i = 0; i < 4; i++) block(body, i === 0 ? diode : inset, 0, 5 - i * 3, 10.82, 4, 0.95, 0.7, 0.1)
  block(head, graphite, 0, 3, 0, 15, 12, 10, 2)
  for (const [i, m] of [rubber, silver, brass, rubber, glass].entries())
    axle(head, m, 0, 4, 4 + i, 6.1 - i * 0.68, 1.6, 24)
  axle(head, rubber, 0, 4, 9, 2.74, 0.5, 24)
  axle(head, glass, 0, 4, 9.33, 2.16, 0.55, 24)
  axle(head, silver, -0.98, 4.78, 9.65, 0.51, 0.1, 12)
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785
    axle(head, graphite, 4.45 * Math.cos(a), 4 + 4.45 * Math.sin(a), 7.1, 0.43, 0.53, 6)
  }
  for (const s of [-1, 1]) {
    const jaw = group(head, s * 4.6, 8, 2)
    jaw.rotation.z = -s * 0.37
    shell(jaw, graphite, [
      [-1, 2, 2, 0],
      [3, 1.8, 1.7, 0.4],
      [6, 0.85, 1.25, 0.05],
      [9, 0.15, 0.2, -2],
    ])
    axle(jaw, brass, 0, 1.8, 1.8, 1, 0.8)
  }
  function pin(p: T.Object3D, r: number) {
    axle(p, graphite, 0, 0, 0, r, r * 1.42)
    axle(p, brass, 0, 0, r * 0.72, r * 0.84, 0.85)
    axle(p, silver, 0, 0, r * 0.9, r * 0.57, 0.83, 6)
    axle(p, rubber, 0, 0, r * 1.08, r * 0.25, 0.48, 6)
  }
  const feet = Array.from({ length: 8 }, (_, i) => {
    const s = i < 4 ? -1 : 1,
      j = i % 4
    const hip = group(body, 10 * s, 10.5 - j * 7, -1)
    pin(hip, 3.7)
    const upper = group(stage),
      lower = group(stage),
      pivot = group(stage),
      ankle = group(stage),
      pad = group(stage)
    pin(pivot, 3.45)
    pin(ankle, 2.42)
    axle(pivot, emitters[i], 0, 0, 3.98, 1.31, 0.45, 10)
    shell(upper, emitters[i], [
      [-0.13, 0.38, 0.1, 3.03],
      [0.12, 0.69, 0.2, 2.8],
      [0.19, 0.22, 0.1, 2.39],
    ])
    shell(lower, emitters[i], [
      [-0.19, 0.58, 0.17, 3.08],
      [-0.06, 0.46, 0.16, 2.92],
      [0.19, 0.17, 0.09, 2.13],
    ])
    for (const side of [-1, 1]) {
      shell(lower, ceramic, [
        [-0.38, 0.27, 0.18, 0.7],
        [-0.15, 0.48, 0.3, 1.2],
        [0.3, 0.16, 0.24, 0.55],
      ]).position.x = side * 1.9
    }
    shell(upper, inset, [
      [-0.5, 1.8, 1.3, 0],
      [-0.32, 3.1, 2.55, 0],
      [0.19, 2.5, 2.1, 0],
      [0.5, 1.66, 1.4, 0],
    ])
    shell(upper, ceramic, [
      [-0.36, 2.6, 0.2, 1.7],
      [-0.22, 2.95, 0.7, 2.25],
      [0.16, 2.38, 0.55, 2.04],
      [0.25, 1.6, 0.12, 1.82],
    ])
    shell(lower, graphite, [
      [-0.5, 2.2, 2.1, 0],
      [-0.3, 2.19, 2.22, 0],
      [0.14, 1.8, 1.5, 0],
      [0.5, 0.95, 0.98, 0],
    ])
    shell(lower, brass, [
      [-0.38, 2.37, 2.38, 0],
      [-0.33, 2.35, 2.37, 0],
    ])
    for (const a of [-1, 1]) {
      place(lower, new T.CylinderGeometry(0.34, 0.55, 0.67, 7), silver, 1.83 * a, 0.06, 0)
      place(upper, new T.CylinderGeometry(0.51, 0.32, 0.48, 7), graphite, 2.5 * a, 0.2, 0.51)
    }
    for (const y of [-0.21, -0.15]) block(upper, graphite, 0, y, 2.9, 4.4, 0.025, 0.72, 0.009)
    place(upper, new T.CylinderGeometry(0.27, 0.3, 0.66, 8), brass, 2.5, -0.02, 1.7)
    shell(lower, inset, [
      [-0.24, 1.35, 0.5, 2],
      [-0.12, 1.55, 0.75, 2.25],
      [0.27, 0.66, 0.4, 1.45],
    ])
    const tube = place(stage, new T.CylinderGeometry(1.25, 0.98, 1, 10), inset, 0, 0, 0)
    const rod = place(stage, new T.CylinderGeometry(0.53, 0.62, 1, 9), silver, 0, 0, 0)
    shell(pad, silver, [
      [-0.5, 1.22, 1, 0],
      [0.15, 0.83, 0.78, 0],
      [0.5, 0.22, 0.31, 0],
    ])
    const jaws = [-1, 1].map((a) => {
      const g = group(pad, 0, 0, 0)
      shell(g, brass, [
        [-0.16, 0.75, 0.7, 0],
        [0.27, 0.61, 0.51, 0],
        [0.52, 0.12, 0.28, 0],
      ])
      g.position.x = a * 1.18
      return g
    })
    const rest = v(s * [39, 61, 63, 43][j], [61, 26, -18, -55][j], 0)
    const pos = v(),
      from = v(),
      to = v()
    let t = 1,
      planted = false,
      lock = -1,
      grab = 0
    function step(
      dt: number,
      target: T.Vector3 | undefined,
      key: number,
      permit: boolean,
      velocity: T.Vector3,
      k: number,
    ) {
      const h = hip.getWorldPosition(v())
      const dest =
        target ||
        rest.clone().multiplyScalar(k).applyQuaternion(body.quaternion).add(body.position).setZ(0)
      if (!planted) {
        pos.copy(dest)
        planted = true
      }
      // An unloading leg must start swinging before the hip passes it.
      // Predict travel to the next half-step and give the opposite diagonal priority.
      const speed = velocity.length() / k
      const lead = 0.056 + 0.018 * Math.min(1, speed / 185)
      const unload = !target && h.clone().addScaledVector(velocity, lead).distanceTo(pos) > k * 78
      if (
        t >= 1 &&
        (lock !== key ||
          (target && pos.distanceTo(dest) > 1) ||
          unload ||
          (permit && pos.distanceTo(dest) > k * 8))
      ) {
        from.copy(pos)
        to.copy(dest)
        if (!target) to.addScaledVector(velocity, lead)
        t = 0
        lock = key
      }
      if (t < 1) {
        // Change the landing prediction until the leg starts descending.
        if (!target && lock === -1 && t < 0.53)
          to.lerp(dest.clone().addScaledVector(velocity, lead), 1 - Math.exp(-dt * 15))
        const swing = T.MathUtils.lerp(0.157, 0.109, Math.min(1, speed / 225))
        t = Math.min(1, t + dt / (lock !== -1 ? 0.29 : swing))
        pos.lerpVectors(from, to, t * t * (3 - 2 * t))
        pos.z += k * (target ? 19 : 13) * Math.sin(Math.PI * Math.pow(t, 0.82))
      }
      // On a sudden reversal or resize fold in the free claw, never scale
      // a rigid spar to bridge the old screen position.
      if (!target || t < 1 || lock !== key) {
        const planar = pos
          .clone()
          .sub(h)
          .setZ(0)
          .clampLength(0, 85 * k)
        pos.x = h.x + planar.x
        pos.y = h.y + planar.y
      }
      const hit = !!target && t === 1 && pos.distanceTo(dest) < 1
      grab += ((hit ? 1 : 0) - grab) * (1 - Math.exp(-24 * dt))
      const pole = v(s * 0.63, [0.6, 0.26, -0.21, -0.58][j], 1.5).applyQuaternion(body.quaternion)
      // First solve the ankle on the sphere about the claw. This lets the
      // tarsus fold upward, even when the foot passes directly under the hip.
      const radius = T.MathUtils.clamp(h.distanceTo(pos) - 10 * k, 12.5 * k, 82 * k)
      const a = knee(h, pos, radius, 12.5 * k, up)
      const joint = knee(h, a, k * 36, k * 48, pole)
      pivot.position.copy(joint)
      ankle.position.copy(a)
      span(upper, h, joint)
      span(lower, joint, a)
      span(pad, a, pos)
      const start = h
        .clone()
        .lerp(joint, 0.49)
        .addScaledVector(up, 2 * k)
      const end = joint.clone().lerp(a, 0.39)
      const piston = start.clone().lerp(end, 0.62)
      span(tube, start, piston)
      span(rod, piston, end)
      for (const g of [tube, rod, upper, lower, pad]) g.scale.x = g.scale.z = k
      for (const g of [pivot, ankle]) g.scale.setScalar(k)
      jaws.forEach((g, n) => {
        g.position.x = (n ? 1 : -1) * (2.1 - grab * 1.2)
        g.rotation.z = (n ? 1 : -1) * (0.16 * grab - 0.055)
      })
      return { hit, pos, key, moving: t < 1 }
    }
    return { step, rest, upper, lower, pad }
  })
  stage.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      obj.castShadow = true
      obj.receiveShadow = true
    }
  })
  function light(phase: number, t: number, legs: number[], enabled = true) {
    const pulse = 0.5 + 0.5 * Math.sin(t * (phase === 6 ? 2.7 : 12))
    const intensity =
      phase === 6
        ? 0.16 + pulse * 0.45
        : phase === 2
          ? 2.3
          : phase === 3
            ? 1.58
            : phase === 4
              ? 0.55 + 1.7 * pulse
              : 0.65 + 0.56 * pulse
    diode.emissiveIntensity = enabled ? intensity : 0
    glass.emissiveIntensity = enabled ? intensity * 1.65 : 0
    emitters.forEach((led, i) => {
      led.emissiveIntensity = enabled
        ? legs.includes(i)
          ? 2.25
          : phase === 1
            ? 0.85 * Math.max(0, Math.cos(8 * t - i * 1.57))
            : 0.1
        : 0
    })
  }
  return { feet, head, body, rear, light }
}
