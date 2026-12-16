import * as T from 'three'
import { folio, lift, sheets } from './folio'
import { pass } from './transfer'
import { dispose, studio, filament, finish, place, v, ease } from './studio'
import { mark } from './ink'

// Local +Y runs from the iridium point to the barrel. The two tines bow
// away from the feed. The breather hole and channel are open all the way through.
function fountain() {
  const g = new T.Group(),
    gold = finish('#ffcf82', 0.92, 0.21),
    edge = finish('#fff4dd', 0.82, 0.18),
    lacquer = finish('#0a1742', 0.66, 0.21)
  const resin = new T.MeshPhysicalMaterial({
    color: 0x02566a,
    metalness: 0.48,
    roughness: 0.18,
    clearcoat: 1,
    iridescence: 0.75,
  })
  function turn(profile: number[][], m: T.Material) {
    place(
      g,
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        80,
      ),
      m,
    )
  }
  turn(
    [
      [0.17, 1.48],
      [0.26, 1.54],
      [0.26, 1.62],
      [0.22, 1.73],
      [0.21, 2.12],
      [0.295, 2.59],
      [0.292, 2.72],
      [0.25, 2.77],
      [0.25, 2.82],
      [0.34, 2.93],
      [0.36, 3.4],
      [0.37, 6.7],
      [0.29, 7.1],
      [0.01, 7.2],
    ],
    resin,
  )
  turn(
    [
      [0.19, 1.52],
      [0.26, 1.49],
      [0.28, 1.51],
      [0.28, 1.57],
      [0.245, 1.64],
    ],
    gold,
  )
  turn(
    [
      [0.29, 2.59],
      [0.315, 2.63],
      [0.315, 2.81],
      [0.32, 2.85],
      [0.35, 2.94],
    ],
    lacquer,
  )
  for (const [r, y] of [
    [0.26, 1.63],
    [0.3, 2.59],
    [0.31, 2.66],
    [0.316, 2.8],
    [0.36, 3.08],
    [0.36, 3.15],
    [0.36, 3.23],
  ]) {
    place(g, new T.TorusGeometry(r, 0.017, 10, 64), gold, 0, y).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 20; i++) {
    const t = (i * Math.PI) / 10
    filament(
      g,
      Array.from({ length: 24 }, (_, j) =>
        v(0.365 * Math.cos(t + j * 0.047), 3.25 + j * 0.14, 0.365 * Math.sin(t + j * 0.047)),
      ),
      0.007,
      i % 5 ? lacquer : gold,
    )
  }
  const base = new T.Shape()
  base.moveTo(0.009, 0)
  base.bezierCurveTo(0.03, 0.19, 0.18, 0.69, 0.34, 0.92)
  base.bezierCurveTo(0.25, 1.18, 0.245, 1.33, 0.22, 1.56)
  base.lineTo(0.002, 1.56)
  base.lineTo(0.002, 0.84)
  base.absarc(0, 0.779, 0.061, Math.PI * 0.5, -Math.PI * 0.45, true)
  base.lineTo(0.009, 0)
  const nib = new T.ExtrudeGeometry(base, {
    depth: 0.047,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 3,
    curveSegments: 25,
  })
  const verts = nib.attributes.position
  function bend(x: number, y: number) {
    return 0.175 * y - 0.84 * x * x
  }
  for (let i = 0; i < verts.count; i++) verts.setZ(i, verts.getZ(i) + bend(verts.getX(i), verts.getY(i)))
  nib.computeVertexNormals()
  for (const side of [-1, 1]) {
    place(g, nib, gold).scale.x = side
    for (let n = 0; n < 4; n++) {
      filament(
        g,
        Array.from({ length: 48 }, (_, j) => {
          const t = j / 47,
            y = 0.34 + n * 0.18 + t * (1.19 - n * 0.18),
            x = 0.035 + 0.18 * Math.sin(t * Math.PI) * (0.66 + 0.33 * Math.sin(t * 5 + n))
          return v(side * x, y, 0.053 + bend(x, y))
        }),
        0.006,
        n % 2 ? lacquer : edge,
      )
    }
    for (let i = 0; i < 4; i++)
      filament(
        g,
        [v(0, 1.01 + i * 0.08, 0.234 + i * 0.014), v(0.09 * side, 1.09 + i * 0.08, 0.24 + i * 0.014)],
        0.009,
        edge,
      )
  }
  place(g, new T.SphereGeometry(0.04, 24, 14), edge)
  return g
}
const foil = `
uniform vec2 size, tip, look;
uniform float time, travel, bloom;
varying vec2 uv0;
float hash(vec2 a){
  vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float rib(float f){return 1.-smoothstep(.02,.18+fwidth(f)*.3,abs(fract(f)-.5));}
void main(){
  vec2 ratio=vec2(size.x/size.y,1.);
  vec2 uv=uv0, q=(uv-tip)*ratio, p=(uv-.5)*ratio;
  float t=time*.17,r=length(q);
  // Refract the engraved lines outward from the moving contact point.
  p+=look*.026+q*(.26*sin(34.*r-t*8.)*exp(-7.*r)+bloom*1.7);
  float g=sin(3.8*p.x+3.6*p.y+t)+.43*sin(7.*p.y-1.8*p.x-t);
  float f=p.y-.127*g+.032*sin(p.x*8.-t);
  float w=smoothstep(.07,.95,1.-abs(f+.23)*2.3);
  float spec=pow(.5+.5*cos(13.*f+g+1.2),7.);
  vec3 c=mix(vec3(.014,.034,.104),vec3(.075,.145,.38),w);
  c+=vec3(.05,.17,.25)*w*spec;
  vec2 pivot=p-vec2(.32,.13);
  float a=atan(pivot.y,pivot.x),l=length(pivot);
  float fluted=l+.027*sin(a*18.+l*10.-t)+.024*cos(a*10.-l*23.);
  float flower=(rib(fluted*89.)*.5+rib((l-.055*sin(a*18.+t+l*10.))*102.)*.35)
   *(1.-smoothstep(.07,.64,l))*smoothstep(.038,.11,l);
  float silk=rib(f*80.+sin(p.x*8.+f*14.)*1.8)*(.17+.32*spec)*w;
  vec3 ink=mix(vec3(.19,.42,.96),vec3(.1,1.,.88),smoothstep(.1,.93,uv.x));
  c+=ink*(silk+flower*.58);
  float press=smoothstep(0.,.12,travel);
  float wake=smoothstep(-.2,.08,tip.x-uv.x+.065*g)*press;
  c=mix(c,c.bgr*vec3(.25,1.1,1.)+vec3(.09,.19,.26)+vec3(.77,.62,.37)*(flower+silk),wake*.85);
  c+=vec3(.54,.86,.94)*(.009/(r+.014)+.34*exp(-r*26.));
  c+=vec3(.99,.71,.37)*exp(-90.*r)*1.5;
  float ring=r+.028*g-bloom*(1.1+ratio.x);
  c+=vec3(.48,1.,.94)*.48*exp(-32.*abs(ring))*(1.-bloom);
  vec3 sky=vec3(.035,.055,.189)+vec3(.13,.20,.65)*exp(-5.*dot(p,p));
  c=mix(c,sky,smoothstep(.22,.99,bloom));
  c+=(hash(gl_FragCoord.xy)-.5)*.049;
  gl_FragColor=vec4(c,1.);
}`
export interface Stroke {
  progress: number
  x: number
  y: number
  out: number
  down: boolean
}
export function engrave(el: HTMLCanvasElement, state: Stroke, loss: () => void) {
  const app = studio(el, loss),
    { scene, camera } = app
  const pen = fountain()
  const desk = new T.Group()
  const paper = sheets(scene)
  paper.root.visible = false
  scene.add(desk)
  desk.add(pen)
  const u = {
    size: { value: new T.Vector2() },
    look: { value: new T.Vector2() },
    tip: { value: new T.Vector2() },
    time: { value: 0 },
    travel: { value: 0 },
    bloom: { value: 0 },
  }
  const sheet = place(
    desk,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader:
        'varying vec2 uv0; void main(){uv0=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: foil,
      depthWrite: false,
      depthTest: false,
    }),
  )
  sheet.frustumCulled = false
  sheet.renderOrder = -10
  const dust = new T.BufferGeometry(),
    coords = new Float32Array(480 * 3)
  const points = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.019,
      color: 0x94fff2,
      transparent: true,
      opacity: 0.82,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  dust.setAttribute('position', new T.BufferAttribute(coords, 3))
  points.frustumCulled = false
  desk.add(points)
  const light = new T.PointLight('#ffde99', 0.6, 2)
  desk.add(light)
  camera.position.z = 8
  const H = 16 * Math.tan((17 * Math.PI) / 180)
  let tilt = 0,
    phase = 0
  const coil = [1, 0, 0, 0]
  app.start((dt, time, still) => {
    const { x, y, out, progress: p, down } = state,
      m = mark(p),
      w = H * camera.aspect
    u.size.value.set(el.clientWidth, el.clientHeight)
    u.time.value = time
    u.look.value.lerp(new T.Vector2(x, y), still ? 1 : ease(8, dt))
    u.tip.value.set(m.x, m.y)
    u.travel.value = p
    u.bloom.value = out
    phase = time + out * 1.5
    camera.position.z =
      8 + (8 / Math.min(1, camera.aspect) - 8) * T.MathUtils.smootherstep(out, 0.12, 0.85)
    const offset = lift(el.clientWidth, el.clientHeight) * T.MathUtils.smootherstep(out, 0.29, 1)
    if (offset > 0)
      camera.setViewOffset(el.clientWidth, el.clientHeight, 0, offset, el.clientWidth, el.clientHeight)
    else if (camera.view?.enabled) camera.clearViewOffset()
    paper.root.visible = out > 0
    if (out > 0) {
      const turn = T.MathUtils.smootherstep(out, 0.23, 1)
      paper.root.rotation.set(-0.28 * turn, 0.11 * turn * Math.sin(phase * 0.52), turn * 0.34)
      paper.bend(phase, coil, out, camera.aspect)
    }
    pen.visible = out < 0.48
    light.intensity = 0.6 * Math.max(0, 1 - out * 3)
    tilt += ((down || camera.aspect < 0.8 ? -0.54 : 0) - tilt) * (still ? 1 : ease(14, dt))
    const s = Math.min(1.05, camera.aspect * 0.93)
    pen.position.set((m.x - 0.5 + out * 0.47) * w, (0.5 - m.y - out * 0.46) * H, out * 5)
    pen.rotation.set(
      0.24 - tilt * 0.48 + 0.09 * y,
      -0.43 + x * 0.42 + 0.14 * Math.sin(time * 0.73),
      -2.48 + tilt - 0.12 * x - out * 1.15,
      'ZXY',
    )
    pen.scale.setScalar(s * (1 + out))
    light.position.copy(pen.position).add(v(-0.16, 0.04, 0.34))
    for (let i = 0; i < coords.length / 3; i++) {
      const b = (i * 0.618034 + time * 0.21) % 1,
        q = mark(Math.max(0, p - b * 0.16)),
        spread = (0.025 + b * b * 0.42) * s
      coords[i * 3] = (q.x - 0.5) * w + spread * Math.sin(i * 3.4 + time)
      coords[i * 3 + 1] = (0.5 - q.y) * H + spread * Math.cos(i * 11.3 + time) + b * b * 0.25
      coords[i * 3 + 2] = b * 0.92 + out * 6
    }
    dust.attributes.position.needsUpdate = true
    points.material.opacity = 0.65 * (1 - out)
    return !still
  })
  return {
    wake: app.wake,
    destroy: app.destroy,
    handoff() {
      scene.remove(desk)
      dispose(desk)
      pass({ canvas: el, land: folio, rig: { app, paper, phase } })
    },
  }
}
