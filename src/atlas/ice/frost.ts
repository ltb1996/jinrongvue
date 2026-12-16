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
// R = heat, G = residual warmth, B = short-lived pressure. Strokes are capsules, including sparse or coalesced events.
const feedback =
  common +
  `
uniform vec4 stroke[12];
uniform float radii[12],dt;
uniform float reveal;
uniform int count;
void main(){
 vec3 cell=texture2D(field,v).rgb;
 float flash=max(0.,cell.b-3.65*dt);
 vec2 uv=coord();
 float dendrite=texture2D(branches,uv*1.83).r;
 float cold=.88+texture2D(rough,uv*1.2).r*.43+dendrite*.86;
 float warm=max(0.,cell.y-dt*.187);
 float heat=max(0.,cell.x-dt*cold*(.174-.119*warm));
 vec2 q=v*scale;
 for(int i=0;i<12;i++){
 if(i>=count)break;
 vec2 p=q-stroke[i].xy*scale, d=(stroke[i].zw-stroke[i].xy)*scale;
 float h=clamp(dot(p,d)/max(dot(d,d),.0000001),0.,1.);
 float r=length(p-h*d)/radii[i];
 float energy=1.-smoothstep(.19,1.13,r);
 heat=max(heat,min(1.,energy*.86+heat*energy*.4));
 warm=max(warm,energy);
 flash=max(flash,energy*energy);
 }
 float spread=0.;
 if(reveal>0.) {
   vec2 d=(.003+min(.05,dt)*1.3)*(.74+dendrite*.62)/scale;
   float n=texture2D(field,v).a;
   for(int i=0;i<8;i++){
     float a=float(i)*.785398;
     n=max(n,texture2D(field,v+d*vec2(cos(a),sin(a))).a);
   }
   spread=max(smoothstep(.14,.65,heat),n*(.984+.016*dendrite));
 }
 gl_FragColor=vec4(heat,warm,flash,spread);
}`
const surface =
  common +
  `
uniform sampler2D subject;
uniform vec2 seed, tip;
uniform float contact, reveal, preview;
uniform vec3 pool;
vec4 throughIce(vec2 uv) {
 vec4 sampleColor=texture2D(subject,uv);
 float coverage=smoothstep(.008,.085,sampleColor.a);
 return vec4(sampleColor.rgb*coverage,coverage);
}
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1013,.1235,.0971));q+=dot(q,q.zyx+24.53);return fract(q.z*(q.x+q.y));}
void main(){
 vec2 uv=coord();
 vec2 web=texture2D(relief,uv*5.2).xy-.5;
 vec2 veins=texture2D(relief,uv.yx*1.78+.2).xy-.5;
 vec2 drift=vec2(texture2D(rough,uv.yx*.92).g,texture2D(rough,uv*1.17).g)-.27;
 uv+=web*.019+veins*.053+drift*.061;
 vec2 n=texture2D(relief,uv).xy-.5;
 float grain=hash(gl_FragCoord.xy)-.5;
 float frost=texture2D(rough,uv).r;
 vec3 embedded=texture2D(branches,uv*1.83).rgb;
 float tree=embedded.r;
 float rock=texture2D(ice,uv+n*.013).g;
 float fissure=texture2D(ice,uv.yx*.81+.18).g;
 float chip=texture2D(ice,uv*3.38+web*.03).g;
 float micro=texture2D(ice,uv.yx*9.27+veins*.034).g;
 float depth=rock*.21+fissure*.21+texture2D(ice,uv*2.15+n*.07).g*.26+chip*.22+micro*.10;
 float stress=length(veins+web*.46)*.84+max(0.,fissure-.65);
 float fault=texture2D(branches,coord()+drift*.046+web*.033).g;
 float rime=smoothstep(.46,.76,chip*.44+micro*.36+fissure*.20);
 vec2 jitter=vec2(texture2D(rough,uv*1.88).r,texture2D(rough,uv.yx*2.2).r)-.27;
 vec2 offset=n*.029+veins*.014+web*.007+jitter*.012+drift*.043;
 vec3 history=texture2D(field,v+offset/scale).rgb;
 float edge=history.x-.245+.16*(depth-.45)-tree*.105+.021*grain;
 float dist=length((v-seed)*scale);
 float wave=reveal*(length(scale)+.46)-dist-.18+(depth-.5)*.17+tree*.06;
 float edgeDist=length((v-pool.xy)*scale);
 float enclosure=pool.z*(.92+.18*preview)-edgeDist+(depth-.51)*.076+fault*.016;
 float clear=max(smoothstep(-.09,.05,edge),smoothstep(-.06,.06,wave));
 clear=max(clear,preview*smoothstep(-.037,.037,enclosure));
 float ring=preview*(1.-smoothstep(.0,.061,abs(enclosure)))*(1.-smoothstep(-.1,.06,wave));
 float cooling=smoothstep(.018,.42,history.x);
 float rim=exp(-abs(edge)*(3.3+5.2*cooling))*smoothstep(.011,.25,history.x+history.y*.74);
 if(history.x<.4 && history.y>0.){
  vec2 dx=vec2(.009/scale.x,0.),dy=vec2(0.,.009/scale.y);
  vec2 xy=v+offset/scale;
  float near=(texture2D(field,xy+dx).x+texture2D(field,xy-dx).x+texture2D(field,xy+dy).x+texture2D(field,xy-dy).x)*.25;
  rim+=.68*exp(-abs(.155-near)*7.4)*smoothstep(.0,.12,history.y)*(1.-smoothstep(.15,.4,history.x));
 }
 float surge=1.-smoothstep(.0,.105,abs(wave));
 float touch=length((v-tip)*scale);
 float push=contact*(1.-smoothstep(.03,.059,touch));
 push=max(push,history.b*history.b*.36);
 float low=1.-v.y;
 vec3 lake=mix(vec3(.105,.235,.192),vec3(.39,.826,.713),low);
 vec3 fog=mix(vec3(.545,.58,.55),vec3(.82,.915,.9),low);
 float thickness=clamp(.36+depth*.314+frost*.14+tree*.155+.082*rime,.15,.95);
 vec3 color=mix(lake,fog,thickness)+vec3(.146,.146,.14)*(depth-.54)+n.x*.144+(stress-.055)*.27;
 color+=(rime-.5)*.043+fault*(.13+.23*rime)+embedded.b*.25;
 float bodyDepth=length((v-tip)*scale);
 float z=texture2D(subject,v+offset*.42/scale).a;
 float separation=1.-smoothstep(.29,.82,z);
 float face=1.-smoothstep(.04,.092,bodyDepth);
 float density=(1.-clear*.88)*(.73+.6*rime)+separation*.36;
 float turbidity=density*(.68+.39*separation)*(1.-.42*face);
 vec2 handUV=v+(offset*1.64+n*.061+veins*.049+web*.037)*turbidity/scale;
 float blur=.00056+(.0011+.0037*separation)*turbidity;
 vec2 b=blur/scale;
 vec4 hand=throughIce(handUV)*.28;
 hand+=.12*(throughIce(handUV+b)+throughIce(handUV-b)+throughIce(handUV+b*vec2(1.,-1.))+throughIce(handUV+b*vec2(-1.,1.)));
 vec2 front=offset*.62*turbidity/scale;
 hand+=.12*(throughIce(handUV+front)+throughIce(handUV-front));
 color=mix(color,lake+vec3(.058,.049,.035),clear);
 float translucence=1.-.985*smoothstep(.439,.592,bodyDepth);
 float inIce=bodyDepth+.23*(chip-.51)+.12*(micro-.52);
 float band=smoothstep(.023,.129,inIce)*(1.-smoothstep(.136,.221,inIce));
 float slush=clamp(.35*(frost-.24)+tree*.62+fault*.39+stress*.95+.142*rime,0.,.73)*(1.-clear);
 float alpha=clamp(.92+.16*clear-.085*rime-.096*band-.34*separation*(1.-.75*clear),.19,1.)*translucence;
 vec3 scatter=vec3(.41,.76,.905)*hand.a;
 hand.rgb=mix(hand.rgb,scatter,(.42*band+.19*slush+.33*separation)*(1.-.76*clear));
 alpha*=1.-slush*.64;
 color=color*(1.-hand.a*alpha)+hand.rgb*alpha;
 float contour=length(vec2(dFdx(hand.g),dFdy(hand.g)));
 color+=clamp(contour-.028,0.,.45)*.69*translucence*(1.-clear)+hand.a*(depth-.51)*.28*translucence;
 color+=grain*.056;
 color+=rim*(1.-preview)*vec3(.96,.88,.81)*(1.-reveal)*(.84+history.y*.42);
 color=mix(color,vec3(.98,1.,.97),smoothstep(.045,.81,push));
 float growth=texture2D(field,v).a;
 growth*=1.-smoothstep(.13,.32,-enclosure)*(1.-smoothstep(.06,.28,reveal));
 float veil=smoothstep(.09,.68,growth)*smoothstep(0.,.092,reveal);
 color=mix(color,vec3(.88,.994,.955),veil*(.67+tree*.2+.28*rime));
 color+=veil*(.2*exp(-14.*abs(edge))+.15*exp(-14.*abs(enclosure))+.72*smoothstep(-.49,.11,wave));
 color+=surge*.54+ring*.59;
 gl_FragColor=vec4(color,1.-smoothstep(.0,.19,wave));
}`

function crystal() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const pen = c.getContext('2d')!
  let s = 75
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
  pen.fillStyle = 'black'
  pen.fillRect(0, 0, 1024, 1024)
  pen.globalCompositeOperation = 'lighter'
  pen.strokeStyle = '#f00000'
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
  // Two banks of splintering ice. Store the ridges separately from the
  // dendrites so that these thin seams don't set the entire cooling rate.
  pen.strokeStyle = '#00ff00'
  function shear(x: number, y: number, angle: number, length: number, width: number, depth: number) {
    const n = Math.ceil(length / 6)
    let turn = angle
    const phase = rand() * 6.28
    for (let i = 0; i < n; i++) {
      const f = i / n
      turn += (angle - turn) * 0.18 + (rand() - 0.5) * 0.36
      const xx = x + 6 * Math.cos(turn),
        yy = y + 6 * Math.sin(turn)
      const strength = Math.sin(Math.PI * f) ** 0.67
      pen.lineWidth = 0.23 + strength * width * (0.47 + rand() * 0.56 + 0.16 * Math.cos(phase + i * 0.58))
      pen.globalAlpha = (0.21 + rand() * 0.65) * strength
      for (const dx of [-1024, 0, 1024]) {
        if (x + dx < -10 || x + dx > 1034) continue
        pen.beginPath()
        pen.moveTo(x + dx, y)
        pen.lineTo(xx + dx, yy)
        pen.stroke()
      }
      if (depth && rand() < 0.09)
        shear(
          x,
          y,
          turn + (rand() < 0.5 ? -1 : 1) * (0.26 + rand() * 0.62),
          length * (0.06 + 0.17 * rand()),
          width * 0.35,
          depth - 1,
        )
      x = xx
      y = yy
    }
  }
  for (let i = 0; i < 41; i++)
    shear(
      rand() * 1024,
      rand() * 1024,
      (i % 3 ? -0.83 : 0.35) + rand() * 0.5,
      50 + rand() * 390,
      0.55 + rand() ** 3 * 3.4,
      2,
    )
  pen.strokeStyle = '#0000ff'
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
export function frost(
  canvas: HTMLCanvasElement,
  fail: () => void,
  present?: (x: number, y: number, held: boolean) => void,
) {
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
    pool: { value: new T.Vector3() },
    preview: { value: 0 },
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
    enclosed = false,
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
    pull = 0,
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
    const target = enclosed ? 1 : 0
    shaders.preview.value += (target - shaders.preview.value) * (1 - Math.exp(-dt * 10))
    const was = x,
      previousY = y
    x += (aim.x - x) * (1 - Math.exp(-(held ? 65 : 21) * dt))
    y += (aim.y - y) * (1 - Math.exp(-(held ? 65 : 21) * dt))
    press += ((held ? 1 : 0) - press) * (1 - Math.exp(-22 * dt))
    roll +=
      ((aim.x - 0.5) * 1.55 + Math.min(0.35, Math.max(-0.35, (was - x) * 7)) * 1.8 - roll) *
      (1 - Math.exp(-8 * dt))
    pull += (T.MathUtils.clamp(((y - previousY) / dt) * 0.64, -1, 1) - pull) * (1 - Math.exp(-dt * 8))
    model.pose(press, roll, low ? 0 : t * 0.001, pull)
    const k = unit * (0.106 + 0.002 * press)
    model.hand.scale.setScalar(k)
    model.hand.position.set((x - 0.5) * width, (0.5 - y) * height - k * (0.29 - 0.23 * press), 0)
    renderer.setRenderTarget(subject)
    renderer.render(scene, camera)
    shaders.contact.value = press
    shaders.tip.value.set(aim.x, 1 - aim.y)
    if (held && !queue.length) queue.push({ a: aim, b: aim, r: 0.059 })
    if (held) lastDraw = t
    // RGBA8 rounds tiny decrements to zero at high refresh rates. Accumulate
    // elapsed time across frames, applying it only once for coalesced input.
    if (queue.length) dirty = true
    if (dirty && !queue.length && t - lastDraw >= 9500) {
      renderer.setRenderTarget(prev)
      renderer.clear()
      dirty = false
    }
    if (dirty && (queue.length || t - cooledAt >= 25 || shaders.reveal.value > 0)) {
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
    present?.(x, y, held)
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
        queue.push({ a: held ? aim : p, b: p, r: 0.065 - 0.019 * Math.min(1, speed / 1.9) })
        lastDraw = performance.now()
      }
      held = down
      aim = p
      wake()
    },
    enclose(loop?: Point & { radius: number }) {
      // A closed stroke clears under the hand. Only a deliberate release navigates.
      enclosed = !!loop && !low
      if (enclosed && loop) shaders.pool.value.set(loop.x, 1 - loop.y, loop.radius / unit)
      canvas.dataset.enclosed = String(enclosed)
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
