import * as T from 'three'

// A cupped palm seen through the ice from the pad side. Loft elliptical
// cross-sections along each digit, with the joints in the resting pose.
export function palm() {
  const hand = new T.Group()
  const resin = new T.ShaderMaterial({
    vertexShader: `varying vec3 n; varying vec3 pos;
 void main(){n=normalMatrix*normal;pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n; varying vec3 pos;
 void main(){
 vec3 N=normalize(n);
 float light=clamp(dot(N,normalize(vec3(.76,.55,.31)))*.68+.48,0.,1.);
 float rim=pow(1.-abs(N.z),2.);
 vec3 c=mix(vec3(.035,.192,.178),vec3(.185,.645,.326),smoothstep(.02,.68,light));
 c=mix(c,vec3(.824,.97,.398),pow(light,5.));
 c+=pow(max(0.,dot(N,normalize(vec3(.61,.27,.75)))),24.)*.23;
 c=mix(c,vec3(.32,.75,.98),clamp(-N.y*.47+rim*.88,0.,1.));
 c*=.825+.17*smoothstep(-.38,.56,pos.z);
 c+=vec3(.11,.13,.2)*rim;
 gl_FragColor=vec4(c,1.);}`,
    side: T.DoubleSide,
  })
  // Coordinates are in fingertip widths, downward from contact.
  function loft(rows: number[][]) {
    const geom = new T.BufferGeometry(),
      pts: number[] = [],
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
        if (j) {
          let a = j * sides + l,
            b = j * sides + ((l + 1) % sides)
          ix.push(a - sides, b - sides, a, b - sides, b, a)
        }
      }
    }
    geom.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geom.setIndex(ix)
    geom.computeVertexNormals()
    const m = new T.Mesh(geom, resin)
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
  const index = loft([
    [0, -0.47, 0, 0.005, 0.005],
    [0, -0.38, 0, 0.28, 0.28],
    [0, -0.14, 0, 0.456, 0.44],
    [0, 0.18, -0.02, 0.46, 0.43],
    [0.01, 0.59, -0.08, 0.409, 0.39],
    [0.015, 0.81, -0.11, 0.432, 0.393],
    [0.04, 1.51, -0.19, 0.452, 0.43],
    [0.043, 1.74, -0.19, 0.442, 0.414],
    [0.04, 1.91, -0.17, 0.508, 0.451],
    [0.05, 2.74, -0.035, 0.55, 0.53],
    [0.04, 3.36, -0.26, 0.35, 0.32],
    [0, 3.6, -0.28, 0.01, 0.01],
  ])
  const curled = [0, 1, 2].map((i) => {
    const x = 1.1 + i * 0.875,
      y = 1.55 + [0, 0.2, 0.62][i],
      w = [0.52, 0.48, 0.412][i]
    return loft([
      [x, y, -0.02, 0.01, 0.01],
      [x, y + 0.09, 0.03, w * 0.63, 0.27],
      [x - 0.025, y + 0.35, 0.119, w, 0.46],
      [x - 0.13, y + 0.72, 0.31, w * 0.97, 0.44],
      [x - 0.32, y + 1.13, 0.48, w * 0.88, 0.416],
      [x - 0.34, y + 1.29, 0.48, w * 0.91, 0.418],
      [x - 0.48, y + 1.67, 0.49, w * 0.87, 0.41],
      [x - 0.54, y + 1.9, 0.435, w * 0.58, 0.29],
      [x - 0.56, y + 2.19, 0.37, 0.01, 0.01],
    ])
  })
  const thumb = loft([
    [0.18, 3.04, 0.82, 0.005, 0.005],
    [0.14, 3.14, 0.83, 0.32, 0.3],
    [-0.02, 3.45, 0.802, 0.51, 0.49],
    [-0.33, 3.85, 0.53, 0.594, 0.52],
    [-0.39, 4.08, 0.36, 0.563, 0.47],
    [-0.19, 4.5, 0.15, 0.58, 0.46],
    [0.12, 4.92, -0.09, 0.63, 0.38],
    [0.49, 5.16, -0.36, 0.13, 0.13],
  ])
  function pose(press: number, sway: number, time: number) {
    index.scale.set(1 + 0.055 * press, 1 - 0.035 * press, 1 - 0.12 * press)
    index.rotation.x = -0.017 * (1 - press)
    thumb.rotation.z = -0.045 * press
    curled.forEach((f, i) => {
      f.rotation.x = 0.032 * press + 0.008 * Math.sin(time * 2 - i)
      f.rotation.z = -0.018 * press + 0.012 * sway
    })
    hand.rotation.set(0.053 + 0.05 * press, 0.13 * sway, 0.195 * sway, 'ZXY')
  }
  return { hand, pose }
}
