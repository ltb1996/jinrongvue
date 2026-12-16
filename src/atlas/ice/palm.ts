import * as T from 'three'

// A cupped palm seen through the ice from the pad side. Loft elliptical
// cross-sections along each digit, with the joints in the resting pose.
export function palm() {
  const hand = new T.Group()
  const pressure = { value: 0 }
  const drift = { value: 0 }
  const trail = { value: 0 }
  const skin = new T.ShaderMaterial({
    uniforms: { pressure, drift, trail },
    vertexShader: `varying vec3 n; varying vec3 pos; varying float depth;
 attribute vec3 flex;
 uniform float pressure, drift,trail;
 void main(){
   vec3 p=position;
   p+=flex*pressure;
   float stem=smoothstep(-2.47,-.33,p.y)* (1.-smoothstep(.54,.75,abs(p.x)));
   p.x-=stem*(.12*p.x+.084*pressure);
   p.x+=.12*smoothstep(1.06,1.98,-p.y)*(1.-smoothstep(1.98,2.91,-p.y));
   float wrist=smoothstep(.12,4.5,-p.y);
   p.x+=drift*(flex.y*.42+.47*wrist);
   p.y+=wrist*trail*.56;
   p.z-=wrist*(.16+.15*abs(trail));
   pos=p;
   n=normalMatrix*normal;
   depth=(modelMatrix*vec4(p,1.)).z/length(modelMatrix[0].xyz);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `varying vec3 n; varying vec3 pos; varying float depth;
 void main(){
   vec3 face=normalize(cross(dFdx(pos),dFdy(pos)));
   vec3 N=normalize(mix(n,face*sign(dot(face,n)),.24));
   float rim=pow(1.-min(1.,abs(N.z)),2.);
   float key=max(0.,dot(N,normalize(vec3(-.46,.25,.88))));
   float edge=max(0.,dot(N,normalize(vec3(.84,.2,.49))));
   float scatter=smoothstep(-.7,.83,depth);
   float bounce=clamp(-N.y*.61+rim*.96+smoothstep(3.9,5.1,-pos.y)*.84,0.,1.);
   vec3 c=mix(vec3(.018,.225,.19),vec3(.097,.71,.21),.12+.56*scatter+.27*edge);
   c=mix(c,vec3(.77,1.,.35),key*key*scatter*.806);
   c+=pow(key,14.)*vec3(.19,.13,.17)+edge*edge*vec3(.07,.14,.03);
   c=mix(c,vec3(.42,.88,1.),bounce*.83);
   c+=rim*vec3(.17,.26,.3);
   c*=.68+.31*smoothstep(.09,.79,depth);
   float knuckle=smoothstep(.35,.82,pos.x)*smoothstep(1.66,2.93,-pos.y);
   float crease=abs(-pos.y-2.91-pos.x*.15-.065*cos(pos.x*6.7));
   c*=1.-knuckle*.22*exp(-crease*20.);
   c*=1.-.48*smoothstep(3.36,4.56,-pos.y);
   c+=.058*vec3(.07,.89,.32)*knuckle*smoothstep(.45,.96,depth);
   float indexMask=1.-smoothstep(.36,.53,abs(pos.x));
   float folds=exp(-abs(pos.y+.61+pos.x*pos.x*.27)*32.)+.52*exp(-abs(pos.y+1.55-pos.x*pos.x*.24)*35.);
   c*=1.-folds*indexMask*.24;
   c+=.092*vec3(.84,1.,.05)*smoothstep(.0,.5,N.z)*scatter;
   // Pack the camera-facing skin's true height into alpha. Zero denotes empty space.
   gl_FragColor=vec4(c,clamp(.50+.31*depth,.045,1.));
 }`,
    side: T.DoubleSide,
  })
  // Coordinates are in fingertip widths, downward from contact.
  function loft(rows: number[][], curl = 0) {
    const geom = new T.BufferGeometry(),
      pts: number[] = [],
      flex: number[] = [],
      ix: number[] = []
    const at = (n: number, i: number) => rows[Math.max(0, Math.min(rows.length - 1, n))][i]
    const sides = 32,
      last = (rows.length - 1) * 5
    for (let j = 0; j <= last; j++) {
      const k = Math.min(rows.length - 2, Math.floor(j / 5)),
        f = j / 5 - k
      const [x, y, z, rx, rz] = rows[0].map((_, i) => {
        const a = at(k - 1, i),
          b = at(k, i),
          c = at(k + 1, i),
          d = at(k + 2, i)
        return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
      })
      for (let l = 0; l < sides; l++) {
        const angle = (l * Math.PI * 2) / sides
        const u = Math.cos(angle),
          a = Math.sin(angle)
        // Rotate the cross section into the bend. A curled knuckle has a rounded
        // dorsal ridge and a narrower, tucked-in pad on its return side.
        const pitch = curl > 0 ? Math.atan2(at(k + 1, 2) - at(k, 2), at(k + 1, 1) - at(k, 1)) * 0.54 : 0
        const ridge = curl > 0 ? Math.max(0, a) * Math.exp(-Math.pow((j / last - 0.57) * 8, 2)) : 0
        pts.push(
          x + u * rx * (1 - 0.056 * a),
          -y + a * rz * Math.sin(pitch),
          z + a * rz * Math.cos(pitch) + ridge * 0.065,
        )
        // The fingertip stays on the glass. Flex the two distal joints of
        // each folded finger independently about its own knuckle.
        const t = j / last
        const bend = T.MathUtils.smoothstep(t, 0.18, 0.76) + 0.55 * T.MathUtils.smoothstep(t, 0.65, 1)
        if (curl > 0) flex.push(-bend * curl * 0.42, bend * curl * 0.51, -bend * curl)
        else if (curl < 0) {
          const pad = 1 - T.MathUtils.smoothstep(y, 0.12, 0.82)
          flex.push(
            0.054 * pad * Math.cos(angle) - 0.082 * Math.sin(Math.PI * t),
            0.05 * pad,
            (0.58 - 0.13 * Math.sin(angle)) * pad + 0.14 * Math.sin(t * Math.PI),
          )
        } else flex.push(0, 0, 0)
        if (j) {
          let a = j * sides + l,
            b = j * sides + ((l + 1) % sides)
          ix.push(a - sides, b - sides, a, b - sides, b, a)
        }
      }
    }
    geom.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geom.setAttribute('flex', new T.Float32BufferAttribute(flex, 3))
    geom.setIndex(ix)
    geom.computeVertexNormals()
    const m = new T.Mesh(geom, skin)
    hand.add(m)
    return m
  }
  loft([
    [0.94, 2.36, -0.42, 0.01, 0.01],
    [1, 2.55, -0.72, 1.38, 0.44],
    [1.13, 3.32, -0.82, 1.85, 0.68],
    [1.04, 4.23, -0.84, 1.76, 0.69],
    [0.94, 5.25, -0.68, 1.29, 0.54],
    [0.91, 5.94, -0.85, 1.13, 0.59],
    [0.86, 8, -1.6, 1.34, 0.66],
    [0.91, 20, -3, 1.6, 0.7],
  ])
  loft(
    [
      [-0.08, -0.57, -0.09, 0.005, 0.005],
      [-0.07, -0.49, -0.075, 0.254, 0.26],
      [-0.045, -0.31, -0.01, 0.393, 0.398],
      [0, -0.01, 0.06, 0.444, 0.465],
      [0.095, 0.32, 0.012, 0.45, 0.439],
      [0.124, 0.54, -0.146, 0.419, 0.414],
      [0.118, 0.67, -0.238, 0.446, 0.436],
      [0.071, 1.04, -0.51, 0.422, 0.411],
      [0.024, 1.47, -0.52, 0.426, 0.398],
      [0.011, 1.66, -0.284, 0.482, 0.464],
      [0.02, 1.81, -0.272, 0.498, 0.465],
      [-0.036, 2.25, -0.05, 0.519, 0.48],
      [-0.046, 2.88, 0.109, 0.567, 0.562],
      [0.063, 3.39, 0.042, 0.57, 0.54],
      [0.231, 3.83, -0.243, 0.424, 0.38],
      [0.382, 4.01, -0.42, 0.01, 0.01],
    ],
    -1,
  )
  const curled = [0, 1, 2].map((i) => {
    const x = 1.028 + i * 0.921,
      y = 1.68 + [0, 0.16, 0.61][i],
      w = [0.515, 0.484, 0.417][i],
      length = [1.08, 0.995, 0.825][i]
    return loft(
      [
        [x - 0.22, y, -0.32, 0.01, 0.01],
        [x - 0.087, y + 0.064, -0.178, w * 0.75, 0.31],
        [x, y + 0.26, 0.03, w, 0.483],
        [x - 0.02, y + 0.61, 0.33, w * 1.02, 0.54],
        [x - 0.12, y + 0.99 * length, 0.49, w * 0.94, 0.48],
        [x - 0.22, y + 1.33 * length, 0.61, w * 0.89, 0.44],
        [x - 0.3, y + 1.5 * length, 0.53, w * 1.036, 0.461],
        [x - 0.46, y + 1.99 * length, 0.56, w * 0.91, 0.425],
        [x - 0.61, y + 2.32 * length, 0.18, w * 0.83, 0.389],
        [x - 0.742, y + 2.54 * length, 0.41, w * 0.53, 0.26],
        [x - 0.746, y + 2.64 * length, 0.37, 0.01, 0.01],
      ],
      [0.18, 0.24, 0.265][i],
    )
  })
  const thumb = loft([
    [-0.75, 3.34, 0.432, 0.01, 0.01],
    [-0.788, 3.43, 0.557, 0.308, 0.31],
    [-0.781, 3.7, 0.658, 0.532, 0.506],
    [-0.761, 4.02, 0.615, 0.535, 0.483],
    [-0.59, 4.24, 0.28, 0.483, 0.48],
    [-0.34, 4.43, 0.014, 0.52, 0.46],
    [0.12, 4.81, -0.09, 0.54, 0.38],
    [0.49, 5.06, -0.36, 0.13, 0.13],
  ])
  function pose(press: number, sway: number, time: number, drag = 0) {
    pressure.value = press
    drift.value = sway
    trail.value = drag
    thumb.rotation.z = 0.032 * press - 0.02 * sway
    curled.forEach((f, i) => {
      f.rotation.x = -0.014 * press + 0.013 * Math.sin(time * 1.94 - i * 0.8)
      f.rotation.z = -0.008 * press + 0.012 * sway + 0.006 * Math.cos(time * 1.76 - i)
    })
    hand.rotation.set(0.026 + 0.063 * press, 0.17 * sway - 0.085, 0.21 * sway + 0.125, 'ZXY')
  }
  return { hand, pose }
}
