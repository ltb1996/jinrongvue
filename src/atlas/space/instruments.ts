import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { finish, filament, place, v } from './studio'
import type { Specimen } from '../lab/lessons'

type V = T.Vector3
type Section = {
  body: T.Group
  normal: V
  open: V
  wheel: T.Group
  light: T.MeshStandardMaterial
  name: (s: string, active: boolean) => void
}
function plaque(parent: T.Group, x: number, y: number, z: number, width: number) {
  const sheet = document.createElement('canvas')
  sheet.width = 384
  sheet.height = 112
  const ctx = sheet.getContext('2d')!,
    map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const tag = place(
    parent,
    new T.PlaneGeometry(width, (width * 112) / 384),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthTest: false,
      alphaTest: 0.2,
      toneMapped: false,
    }),
    x,
    y,
    z,
  )
  tag.name = 'readout'
  tag.userData.anchor = tag.position.clone()
  tag.renderOrder = 4
  let last = ''
  return (label: string, active: boolean) => {
    if (label + active === last) return
    last = label + active
    ctx.clearRect(0, 0, 384, 112)
    ctx.beginPath()
    ctx.roundRect(1, 1, 382, 110, 28)
    ctx.fillStyle = active ? '#a6ffe0' : '#101d42'
    ctx.fill()
    ctx.fillStyle = active ? '#092b39' : '#fff'
    ctx.font = 'bold 72px Consolas, Microsoft YaHei'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (width < 1) ctx.scale(1.86, 1)
    ctx.fillText(label, width < 1 ? 192 / 1.86 : 192, 60, width < 1 ? 184 : 346)
    ctx.resetTransform()
    map.needsUpdate = true
  }
}
export function instrument(root: T.Group, kind: number) {
  const gold = finish('#ffd596', 0.88, 0.23),
    enamel = finish('#14215b', 0.52, 0.25),
    chrome = finish('#b9cfe6', 0.91, 0.22)
  const glass = new T.MeshPhysicalMaterial({
    color: '#a3edfa',
    metalness: 0.36,
    roughness: 0.16,
    iridescence: 0.92,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })
  const mint = finish('#39e2be', 0.45, 0.25)
  const parts: Section[] = [],
    markers: T.Mesh[] = [],
    edges: T.Mesh[] = [],
    bells: T.Mesh[] = []
  function section(i: number, normal: V, open: V, label: V, width = 1.28) {
    const body = new T.Group(),
      wheel = new T.Group()
    body.userData.pick = i
    root.add(body)
    body.position.copy(normal)
    body.add(wheel)
    const light = finish(
      ['#4076ed', '#8271f9', '#18afc9', '#3a73e5', '#1eb9a4', '#19bbce'][i],
      0.58,
      0.23,
    )
    parts.push({ body, normal, open, wheel, light, name: plaque(body, label.x, label.y, label.z, width) })
    return parts[i]
  }
  function box(
    g: T.Object3D,
    w: number,
    h: number,
    d: number,
    mat: T.Material,
    x = 0,
    y = 0,
    z = 0,
    r = 0.11,
  ) {
    return place(g, new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z)
  }
  function disk(g: T.Object3D, r: number, h: number, y: number, m: T.Material) {
    return place(g, new T.CylinderGeometry(r, r, h, 56), m, 0, y)
  }
  function ring(g: T.Object3D, r: number, y: number, m: T.Material, thickness = 0.032) {
    const band = place(g, new T.TorusGeometry(r, thickness, 8, 64), m, 0, y)
    band.rotation.x = Math.PI / 2
    return band
  }
  function marks(g: T.Group, r: number, y: number, count: number) {
    const ticks = new T.InstancedMesh(new T.BoxGeometry(0.025, 0.075, 0.037), gold, count)
    for (let j = 0; j < count; j++) {
      const a = (j * 2 * Math.PI) / count
      ticks.setMatrixAt(
        j,
        new T.Matrix4().makeRotationY(a).setPosition(r * Math.sin(a), y, r * Math.cos(a)),
      )
    }
    g.add(ticks)
  }
  if (kind === 3) {
    // Separate the source wells, coordinate grid and ZRender output in depth.
    for (const [i, d] of [
      [0, 1],
      [1, -1],
      [2, 0],
    ]) {
      const original = parts.length
      const { body, light } = section(
        original,
        v(0, 0, d * 0.24),
        v(d * 1.13, d * -0.45, d * 1.18),
        v(d * 1.03, -1.26, 0.19),
        1.23,
      )
      body.userData.pick = i
      box(body, 3.95, 2.25, 0.105, glass)
      for (const y of [-1.12, 1.12]) {
        box(body, 3.92, 0.045, 0.11, light, 0, y)
        for (const x of [-1.87, 1.87]) place(body, new T.SphereGeometry(0.066, 14, 12), gold, x, y, 0.061)
      }
      for (const x of [-1.96, 1.96]) box(body, 0.042, 2.16, 0.08, chrome, x)
      if (i === 2) {
        for (let k = 0; k < 7; k++) box(body, 0.013, 1.88, 0.018, chrome, (k - 3) * 0.55, 0, 0.062)
        for (let k = 0; k <= 4; k++)
          box(body, 3.44, 0.016, 0.022, k === 0 ? gold : chrome, 0, k * 0.46 - 0.92, 0.062)
      } else {
        for (let k = 0; k < 7; k++) {
          if (i === 0) {
            const point = place(body, new T.SphereGeometry(0.09, 26, 16), mint, (k - 3) * 0.55, 0, 0.12)
            point.userData.pick = 10 + k
            markers.push(point)
            if (k < 6) edges.push(place(body, new T.CylinderGeometry(0.026, 0.026, 1, 12), gold))
          } else {
            const column = box(body, 0.29, 1, 0.105, light, (k - 3) * 0.55, 0, 0.1, 0.046)
            column.userData.pick = 10 + k
            bells.push(column)
          }
        }
      }
    }
  } else if (kind === 1) {
    // Component tree with keyed sockets and twin child boards.
    for (const [i, x, y] of [
      [0, 0, 1.32],
      [1, -1.17, 0.08],
      [2, 1.17, 0.08],
      [3, -1.17, -1.2],
      [4, 1.17, -1.2],
    ]) {
      const { body, wheel, light } = section(
        i,
        v(x, y, 0),
        v(x * 1.39, y * 1.24, i === 0 ? 0.25 : i < 3 ? 0.72 : -0.62),
        v(0, 0, 0.25),
        1.31,
      )
      box(body, 1.78, 0.86, 0.3, enamel)
      box(body, 1.7, 0.8, 0.1, light, 0, 0, 0.152)
      box(body, 1.89, 0.98, 0.056, glass, 0, 0, -0.18)
      for (const dx of [-0.75, 0.75])
        for (const dy of [-0.27, 0.27])
          place(body, new T.SphereGeometry(0.053, 14, 10), gold, dx, dy, 0.218)
      for (let j = 0; j < 8; j++) box(body, 0.085, 0.135, 0.06, gold, (j - 3.5) * 0.157, -0.446)
      if (!i) {
        for (let j = 0; j < 3; j++) {
          filament(
            wheel,
            [v(-0.46, 0.64 + j * 0.08, 0.1), v(0, 0.43 + j * 0.08, 0.1), v(0.46, 0.64 + j * 0.08, 0.1)],
            0.033,
            mint,
          )
        }
      }
    }
  } else if (kind === 2) {
    // Stack at centre, Promise jobs on the inner path, host tasks on the outer.
    for (const [i, x, z] of [
      [0, 0, -0.7],
      [1, -1.55, 0.6],
      [2, 1.55, 0.6],
    ]) {
      const { body, wheel, light } = section(
        i,
        v(x, i ? -0.38 : 0.57, z),
        v(x * 1.18, i ? -0.67 : 1, z * 1.45),
        v(0, i ? -0.61 : -0.28, 0.72),
        1.34,
      )
      if (i === 0) {
        for (let j = 0; j < 4; j++) {
          const p = box(wheel, 1.48, 0.225, 1.22, j === 3 ? light : enamel, 0, j * 0.285 - 0.05)
          p.rotation.y = 0.12 * j
          box(wheel, 1.45, 0.035, 1.2, j === 3 ? mint : gold, 0, j * 0.285 - 0.178).rotation.y = 0.12 * j
        }
      } else {
        disk(body, 0.78, 0.28, -0.18, enamel)
        ring(wheel, 0.76, -0.024, chrome)
        ring(wheel, 0.57, 0.022, light, 0.092)
        marks(wheel, 0.722, -0.14, 32)
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3
          bells.push(
            place(
              wheel,
              new T.SphereGeometry(0.125, 20, 16),
              k ? light : gold,
              0.55 * Math.sin(a),
              0.132,
              0.55 * Math.cos(a),
            ),
          )
        }
        disk(wheel, 0.29, 0.32, 0.07, light)
        disk(wheel, 0.24, 0.043, 0.24, gold)
      }
    }
  } else if (kind === 4) {
    // The template barrel feeds a route selector and three sample reels.
    for (const [i, x] of [
      [0, -1.55],
      [1, 0],
      [2, 1.55],
    ]) {
      const { body, wheel, light } = section(
        i,
        v(x, 0, 0),
        v(x * 1.21, (i - 1) * 0.78, -i * 0.24),
        v(0, -1.25, 0.5),
        1.49,
      )
      for (const y of [-0.96, 0.96]) {
        disk(body, 0.65, 0.16, y, enamel)
        ring(body, 0.648, y, gold)
        disk(body, 0.55, 0.08, y * 1.125, light)
      }
      for (const dx of [-0.5, 0.5]) box(body, 0.078, 1.82, 0.078, chrome, dx, 0, -0.34)
      if (i === 0) {
        disk(wheel, 0.49, 1.66, 0, light)
        for (let j = 0; j < 5; j++) {
          ring(wheel, 0.498, j * 0.34 - 0.69, chrome)
          marks(wheel, 0.5, j * 0.34 - 0.55, 24)
        }
        filament(
          wheel,
          Array.from({ length: 120 }, (_, j) =>
            v(0.52 * Math.sin(j * 0.26), j * 0.0138 - 0.82, 0.52 * Math.cos(j * 0.26)),
          ),
          0.032,
          gold,
        )
      } else if (i === 1) {
        disk(body, 0.575, 1.78, 0, glass)
        for (let j = 0; j < 4; j++)
          ring(wheel, 0.37, 0, j % 2 ? gold : light, 0.04).rotation.z = (j * Math.PI) / 4
        place(wheel, new T.OctahedronGeometry(0.29, 1), mint)
      } else
        for (let j = 0; j < 3; j++) {
          disk(wheel, 0.48, 0.48, j * 0.57 - 0.57, light)
          marks(wheel, 0.481, j * 0.57 - 0.57, 16)
          ring(wheel, 0.472, j * 0.57 - 0.34, gold)
          bells.push(place(wheel, new T.SphereGeometry(0.118, 20, 16), gold, 0, j * 0.57 - 0.57, 0.495))
        }
    }
  } else if (kind === 6) {
    // Two cylinders per month share a zero plane. Pull the gold insert out
    // of its transparent sleeve to compare both quantities side by side.
    for (let i = 0; i < 6; i++) {
      const x = i - 2.5
      const { body, wheel, light } = section(
        i,
        v(x * 0.84, 0, 0),
        v(x * 0.97, 0, 0),
        v(0, -1.56, 0.32),
        0.82,
      )
      disk(body, 0.391, 0.145, -1.3, enamel)
      ring(body, 0.373, -1.222, light)
      marks(body, 0.389, -1.3, 28)
      const sleeve = new T.Group()
      body.add(sleeve)
      disk(sleeve, 0.308, 1, 0.5, glass)
      ring(sleeve, 0.296, 1, chrome, 0.025)
      for (let j = 1; j < 10; j++) ring(sleeve, 0.312, j * 0.1, mint, 0.006)
      sleeve.position.y = -1.22
      sleeve.name = 'balance'
      disk(wheel, 0.18, 1, 0.5, gold)
      ring(wheel, 0.18, 1, gold, 0.018)
      wheel.position.y = -1.22
    }
  } else {
    // Through three axial couplers and back along the response arc.
    for (let i = 0; i < 3; i++) {
      const { body, wheel, light } = section(
        i,
        v((i - 1) * 1.64, 0, 0),
        v((i - 1) * 2.04, (i - 1) * 0.59, -i * 0.22),
        v(0, -1.39, 0.31),
        1.36,
      )
      const rotor = new T.Group()
      rotor.rotation.z = Math.PI / 2
      wheel.add(rotor)
      for (const y of [-0.28, 0.28]) {
        ring(rotor, 0.81, y, chrome, 0.078)
        ring(rotor, 0.666, y, light, 0.072)
        ring(rotor, 0.85, y * 0.67, gold)
        marks(rotor, 0.835, y, 28)
      }
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * Math.PI) / 9
        box(
          rotor,
          0.14,
          0.45,
          0.34,
          j % 3 ? enamel : light,
          0.77 * Math.sin(a),
          0,
          0.77 * Math.cos(a),
        ).rotation.y = a
      }
      if (i !== 1) disk(rotor, 0.58, 0.42, 0, glass)
    }
  }
  function refresh(a: Specimen) {
    parts.forEach(({ body, name }, i) => {
      const k = body.userData.pick
      name(a.tags[k], k === a.active)
      if (kind === 6) {
        body.getObjectByName('balance')!.scale.y = (a.values[2 * i] * 3) / a.limit
        parts[i].wheel.scale.y = (a.values[2 * i + 1] * 3) / a.limit
      }
      if (kind === 1 && i === 2) body.scale.setScalar(a.broken ? 0.78 : 1)
    })
    if (kind === 3) {
      markers.forEach((m, k) => {
        const h = (a.values[k] / a.limit) * 1.84
        m.position.y = h - 0.92
        m.scale.setScalar(a.selected === k ? 1.62 : 1)
        m.material = a.selected === k ? gold : mint
        bells[k].scale.y = h
        bells[k].position.y = h / 2 - 0.92
        bells[k].material = a.selected === k ? gold : parts[1].light
      })
      edges.forEach((edge, i) => {
        const a = markers[i].position,
          b = markers[i + 1].position
        edge.position.lerpVectors(a, b, 0.5)
        edge.scale.y = a.distanceTo(b)
        edge.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize())
      })
    }
    if (kind === 2) {
      // The empty plate is the base of the stack. Each lit queue holds one job.
      parts[0].wheel.children.forEach((frame, i) => {
        frame.visible = i < 2 || a.tags[0] !== '—'
      })
    }
    if (kind === 2)
      bells.forEach((m, i) => {
        m.visible =
          a.topic === 0
            ? i % 6 === 0 && a.tags[1 + Math.floor(i / 6)].includes(i < 6 ? 'then' : 'timer')
            : i % 6 === 0
      })
  }
  return { parts, refresh, markers }
}
