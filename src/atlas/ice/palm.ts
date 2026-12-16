import * as T from 'three'

// A cupped palm seen through the ice from the pad side. Loft elliptical
// cross-sections along each digit, with the joints in the resting pose.
export function palm() {
  const hand = new T.Group()
  const pressure = { value: 0 }
  const drift = { value: 0 }
  const skin = new T.ShaderMaterial({
    uniforms: { pressure, drift },
    vertexShader: `varying vec3 n; varying vec3 pos; varying float depth;
 attribute vec3 flex;
 uniform float pressure, drift;
 void main(){
   vec3 p=position;
   p+=flex*pressure;
   p.x+=drift*flex.y*.42;
   pos=p;
   n=normalMatrix*normal;
   depth=p.z;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `varying vec3 n; varying vec3 pos; varying float depth;
 void main(){
   vec3 N=normalize(n);
   float rim=pow(1.-abs(N.z),2.);
   float key=max(0.,dot(N,normalize(vec3(-.46,.25,.88))));
   float edge=max(0.,dot(N,normalize(vec3(.84,.2,.49))));
   float scatter=smoothstep(-.43,.88,depth);
   float bounce=clamp(-N.y*.61+rim*.96+smoothstep(3.9,5.1,-pos.y)*.84,0.,1.);
   vec3 c=mix(vec3(.018,.225,.19),vec3(.097,.71,.21),.12+.56*scatter+.27*edge);
   c=mix(c,vec3(.77,1.,.35),key*key*scatter*.806);
   c+=pow(key,14.)*vec3(.19,.13,.17)+edge*edge*vec3(.07,.14,.03);
   c=mix(c,vec3(.42,.88,1.),bounce*.83);
   c+=rim*vec3(.17,.26,.3);
   c*=.74+.26*smoothstep(.07,.76,depth);
   gl_FragColor=vec4(c,1.);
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
        pts.push(x + Math.cos(angle) * rx, -y, z + Math.sin(angle) * rz)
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
            -0.16 * pad * Math.sin(angle),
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
      [-0.148, -0.59, -0.09, 0.005, 0.005],
      [-0.119, -0.51, -0.075, 0.24, 0.26],
      [-0.082, -0.31, -0.01, 0.411, 0.402],
      [0, -0.01, 0.06, 0.468, 0.46],
      [0.095, 0.32, 0.012, 0.45, 0.439],
      [0.124, 0.54, -0.146, 0.419, 0.414],
      [0.118, 0.67, -0.238, 0.446, 0.436],
      [0.045, 1.04, -0.39, 0.44, 0.411],
      [0.018, 1.47, -0.39, 0.445, 0.398],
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
    const x = 1.069 + i * 0.916,
      y = 1.67 + [0, 0.21, 0.69][i],
      w = [0.543, 0.506, 0.452][i],
      length = [1, 0.974, 0.8][i]
    return loft(
      [
        [x - 0.22, y, -0.32, 0.01, 0.01],
        [x - 0.087, y + 0.064, -0.178, w * 0.75, 0.31],
        [x, y + 0.26, 0.03, w, 0.483],
        [x - 0.02, y + 0.61, 0.33, w * 1.02, 0.54],
        [x - 0.12, y + 0.99 * length, 0.56, w * 0.98, 0.5],
        [x - 0.26, y + 1.33 * length, 0.69, w * 0.95, 0.47],
        [x - 0.328, y + 1.5 * length, 0.723, w * 0.98, 0.482],
        [x - 0.55, y + 1.99 * length, 0.688, w * 0.93, 0.434],
        [x - 0.69, y + 2.32 * length, 0.537, w * 0.83, 0.389],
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
  function pose(press: number, sway: number, time: number) {
    pressure.value = press
    drift.value = sway
    thumb.rotation.z = 0.032 * press - 0.02 * sway
    curled.forEach((f, i) => {
      f.rotation.x = -0.014 * press + 0.013 * Math.sin(time * 1.94 - i * 0.8)
      f.rotation.z = -0.008 * press + 0.012 * sway + 0.006 * Math.cos(time * 1.76 - i)
    })
    hand.rotation.set(0.044 + 0.042 * press, 0.105 * sway, 0.205 * sway, 'ZXY')
  }
  return { hand, pose }
}
