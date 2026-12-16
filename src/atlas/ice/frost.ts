import * as T from 'three'
import { palm } from './palm'
import { dispose } from '../space/studio'
import ice from './Color.webp'
import normal from './NormalGL.webp'
import rough from './Roughness.webp'

const vertexShader = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const common = `varying vec2 v;
uniform sampler2D field, ice, rough, relief, branches;
uniform vec2 scale;
vec2 coord(){return (v-.5)*scale*.36+.36;}
`
// R = heat, G = residual warmth. Strokes are capsules, including sparse or coalesced events.
const feedback =
  common +
  `
uniform vec4 stroke[12];
uniform float radii[12],dt;
uniform int count;
void main(){
 vec2 cell=texture2D(field,v).rg;
 vec2 uv=coord();
 float dendrite=texture2D(branches,uv*1.83).r;
 float cold=.88+texture2D(rough,uv*1.2).r*.43+dendrite*.86;
 float warm=max(0.,cell.y-dt*.32);
 float heat=max(0.,cell.x-dt*cold*(.18-.14*warm));
 vec2 q=v*scale;
 for(int i=0;i<12;i++){
 if(i>=count)break;
 vec2 p=q-stroke[i].xy*scale, d=(stroke[i].zw-stroke[i].xy)*scale;
 float h=clamp(dot(p,d)/max(dot(d,d),.0000001),0.,1.);
 float r=length(p-h*d)/radii[i];
 float energy=1.-smoothstep(.19,1.13,r);
 heat=max(heat,min(1.,energy*.86+heat*energy*.4));
 warm=max(warm,energy);
 }
 gl_FragColor=vec4(heat,warm,0.,1.);
}`
const surface =
  common +
  `
uniform sampler2D subject;
uniform vec2 seed, tip;
uniform float contact, reveal;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec2 uv=coord();
 vec2 web=texture2D(relief,uv*5.2).xy-.5;
 vec2 veins=texture2D(relief,uv.yx*1.78+.2).xy-.5;
 uv+=web*.017+veins*.037;
 vec2 n=texture2D(relief,uv).xy-.5;
 float grain=hash(gl_FragCoord.xy)-.5;
 float frost=texture2D(rough,uv).r;
 float tree=texture2D(branches,uv*1.83).r;
 float rock=texture2D(ice,uv+n*.013).g;
 float fissure=texture2D(ice,uv.yx*.81+.18).g;
 float depth=rock*.34+fissure*.27+texture2D(ice,uv*2.15+n*.07).g*.28+texture2D(ice,uv*5.6).g*.11;
 float stress=length(veins+web*.46)*.84+max(0.,fissure-.65);
 vec2 jitter=vec2(texture2D(rough,uv*1.88).r,texture2D(rough,uv.yx*2.2).r)-.5;
 vec2 offset=n*.035+veins*.014+web*.007+(jitter+grain*.065)*.015;
 vec2 history=texture2D(field,v+offset/scale).rg;
 float edge=history.x-.295+.13*(depth-.45)-tree*.14;
 float dist=length((v-seed)*scale);
 float wave=reveal*(length(scale)+.46)-dist-.18+(depth-.5)*.17+tree*.06;
 float clear=max(smoothstep(-.09,.05,edge),smoothstep(-.06,.06,wave));
 float rim=(1.-smoothstep(.0,.221,abs(edge)))*smoothstep(.02,.25,history.x+history.y*.45);
 float surge=1.-smoothstep(.0,.105,abs(wave));
 float touch=length((v-tip)*scale);
 float push=contact*(1.-smoothstep(.023,.058,touch));
 float low=1.-v.y;
 vec3 lake=mix(vec3(.105,.235,.192),vec3(.39,.826,.713),low);
 vec3 fog=mix(vec3(.545,.58,.55),vec3(.82,.915,.9),low);
 float thickness=clamp(.32+depth*.41+frost*.17+tree*.099,.13,.94);
 vec3 color=mix(lake,fog,thickness)+vec3(.31,.31,.305)*(depth-.54)+n.x*.26+grain*.089+(stress-.055)*.31;
 vec2 handUV=v+(offset*(3.+1.3*frost)+n*.044+veins*.051+web*.018)*(1.-clear)/scale;
 vec4 hand=texture2D(subject,handUV);
 color=mix(color,lake+vec3(.058,.049,.035)+grain*.042,clear);
 float bodyDepth=length((v-tip)*scale);
 float translucence=1.-.92*smoothstep(.39,.7,bodyDepth);
 float alpha=(.65+.24*clear)*translucence;
 color=color*(1.-hand.a*alpha)+hand.rgb*alpha;
 color=mix(color,vec3(.4,.69,.9),smoothstep(.22,.55,bodyDepth)*hand.a*.28);
 float contour=length(vec2(dFdx(hand.g),dFdy(hand.g)));
 color+=clamp(contour-.058,0.,.45)*.33*translucence*(1.-clear)+hand.a*(depth-.51)*.26;
 color+=rim*vec3(.96,.88,.81)*(1.-reveal)*(.58+history.y*.42);
 color=mix(color,vec3(.98,1.,.97),smoothstep(.16,.63,push));
 color+=surge*.22;
 gl_FragColor=vec4(color,1.-smoothstep(.0,.19,wave));
}`

function crystal() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const pen = c.getContext('2d')!
  let s = 75
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
  pen.strokeStyle = 'white'
  function branch(x: number, y: number, a: number, r: number, level: number) {
    const dx = Math.cos(a) * r,
      dy = Math.sin(a) * r
    pen.globalAlpha = 0.3 + rand() * 0.54
    pen.lineWidth = 0.45 + level * 0.36
    pen.beginPath()
    pen.moveTo(x, y)
    pen.lineTo(x + dx, y + dy)
    pen.stroke()
    if (level)
      for (let i = 1; i < 7; i++)
        for (const sign of [-1, 1]) {
          const t = i / 7
          branch(
            x + dx * t,
            y + dy * t,
            a + sign * (0.72 + rand() * 0.3),
            r * (1 - t) * (0.35 + rand() * 0.22),
            level - 1,
          )
        }
  }
  for (let i = 0; i < 91; i++) branch(rand() * 1024, rand() * 1024, rand() * 6.28, 32 + rand() * 130, 2)
  for (let i = 0; i < 3800; i++) {
    const x = rand() * 1024,
      y = rand() * 1024,
      r = 0.26 + Math.pow(rand(), 9) * 2.8
    pen.globalAlpha = 0.3 + rand() * 0.6
    pen.lineWidth = 0.8
    pen.beginPath()
    pen.arc(x, y, r, 0, 5)
    pen.stroke()
  }
  const texture = new T.CanvasTexture(c)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  return texture
}
export type Point = { x: number; y: number }
export function frost(canvas: HTMLCanvasElement, fail: () => void) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false })
  if (!gl) throw Error('no webgl')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, premultipliedAlpha: false })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  camera.position.z = 900
  camera.far = 8000
  const model = palm(),
    scene = new T.Scene()
  scene.add(model.hand)
  const target = () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  let prev = target(),
    next = target()
  const subject = new T.WebGLRenderTarget(1, 1)
  const tex = (src: string) => {
    const t = new T.TextureLoader().load(src, () => wake())
    t.wrapS = t.wrapT = T.RepeatWrapping
    return t
  }
  const shaders = {
    ice: { value: tex(ice) },
    rough: { value: tex(rough) },
    relief: { value: tex(normal) },
    branches: { value: crystal() },
    field: { value: prev.texture },
    subject: { value: subject.texture },
    dt: { value: 0 },
    contact: { value: 0 },
    reveal: { value: 0 },
    stroke: { value: Array.from({ length: 12 }, () => new T.Vector4()) },
    radii: { value: new Float32Array(12) },
    count: { value: 0 },
    scale: { value: new T.Vector2() },
    seed: { value: new T.Vector2(0.5, 0.5) },
    tip: { value: new T.Vector2(0.48, 0.47) },
  }
  const pass = (fragmentShader: string) =>
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: shaders,
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      }),
    )
  const heat = pass(feedback),
    screen = pass(surface)
  let width = 0,
    height = 0,
    unit = 1,
    raf = 0,
    last = 0,
    held = false,
    alive = true,
    lastDraw = -1e5,
    cooledAt = 0,
    dirty = false,
    active = 0,
    rate = 1
  let aim = { x: 0.475, y: 0.525 },
    x = aim.x,
    y = aim.y,
    roll = 0,
    press = 0
  const queue: { a: Point; b: Point; r: number }[] = []
  const low = matchMedia('(prefers-reduced-motion: reduce)').matches
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    width = w
    height = h
    unit = Math.min(h, w * 1.24)
    const d = Math.min(devicePixelRatio, 1.65, Math.sqrt(1700000 / (w * h))) * rate
    renderer.setSize(w * d, h * d, false)
    subject.setSize(Math.ceil(w * d), Math.ceil(h * d))
    const res = Math.min(0.86, 800 / Math.max(w, h))
    for (const t of [prev, next]) t.setSize(Math.round(w * res), Math.round(h * res))
    shaders.scale.value.set(w / unit, h / unit)
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = h / 2
    camera.bottom = -h / 2
    camera.updateProjectionMatrix()
    wake()
  }
  function wake() {
    if (alive && !raf && !document.hidden) raf = requestAnimationFrame(frame)
  }
  function frame(t: number) {
    raf = 0
    if (!alive || document.hidden || !width) return
    const dt = Math.min(0.065, Math.max(0.001, (t - last) * 0.001))
    last = t
    const was = x
    x += (aim.x - x) * (1 - Math.exp(-(held ? 65 : 21) * dt))
    y += (aim.y - y) * (1 - Math.exp(-(held ? 65 : 21) * dt))
    press += ((held ? 1 : 0) - press) * (1 - Math.exp(-22 * dt))
    roll +=
      ((aim.x - 0.5) * 1.55 + Math.min(0.35, Math.max(-0.35, (was - x) * 7)) * 1.8 - roll) *
      (1 - Math.exp(-8 * dt))
    model.pose(press, roll, low ? 0 : t * 0.001)
    const k = unit * (0.095 + 0.006 * press)
    model.hand.scale.setScalar(k)
    model.hand.position.set((x - 0.5) * width, (0.5 - y) * height - k * 0.39 * (1 - press), 0)
    renderer.setRenderTarget(subject)
    renderer.render(scene, camera)
    shaders.contact.value = press
    shaders.tip.value.set(aim.x, 1 - aim.y)
    if (held && !queue.length) queue.push({ a: aim, b: aim, r: 0.064 })
    if (held) lastDraw = t
    // RGBA8 rounds tiny decrements to zero at high refresh rates. Accumulate
    // elapsed time across frames, applying it only once for coalesced input.
    if (queue.length) dirty = true
    if (dirty && !queue.length && t - lastDraw >= 9500) {
      renderer.setRenderTarget(prev)
      renderer.clear()
      dirty = false
    }
    if (dirty && (queue.length || t - cooledAt >= 25)) {
      do {
        const batch = queue.splice(0, 12)
        shaders.count.value = batch.length
        shaders.dt.value = t - cooledAt >= 25 ? Math.min(10, (t - cooledAt) * 0.001) : 0
        if (shaders.dt.value) cooledAt = t
        batch.forEach(({ a, b, r }, i) => {
          shaders.stroke.value[i].set(a.x, 1 - a.y, b.x, 1 - b.y)
          shaders.radii.value[i] = r
        })
        renderer.setRenderTarget(next)
        renderer.render(heat, camera)
        ;[prev, next] = [next, prev]
        shaders.field.value = prev.texture
      } while (queue.length)
    }
    renderer.setRenderTarget(null)
    renderer.render(screen, camera)
    canvas.dataset.ready = 'true'
    if (dt > 0.046 && held && rate === 1 && ++active > 10) {
      rate = 0.72
      size()
    }
    if (
      held ||
      t - lastDraw < 9500 ||
      Math.abs(x - aim.x) + Math.abs(y - aim.y) > 0.00015 ||
      Math.abs((aim.x - 0.5) * 1.55 - roll) > 0.001
    )
      wake()
  }
  const resizer = new ResizeObserver(size)
  resizer.observe(canvas)
  size()
  canvas.addEventListener('webglcontextlost', fail)
  document.addEventListener('visibilitychange', wake)
  return {
    move(p: Point, down: boolean, speed: number) {
      if (down) {
        queue.push({ a: held ? aim : p, b: p, r: 0.069 - 0.034 * Math.min(1, speed / 1.9) })
        lastDraw = performance.now()
      }
      held = down
      aim = p
      wake()
    },
    reveal(p: Point, t: number) {
      shaders.reveal.value = t
      shaders.seed.value.set(p.x, 1 - p.y)
      wake()
    },
    destroy() {
      alive = false
      resizer.disconnect()
      cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', fail)
      document.removeEventListener('visibilitychange', wake)
      for (const t of [
        prev,
        next,
        subject,
        shaders.ice.value,
        shaders.rough.value,
        shaders.relief.value,
        shaders.branches.value,
      ])
        t.dispose()
      dispose(scene)
      dispose(heat)
      dispose(screen)
      renderer.dispose()
    },
  }
}
