import * as T from 'three'
import { place } from './studio'

// A cyclorama lit by two broad strips and a narrow caustic. Reflect its
// horizon as the lens turns. Only redraw when the camera or a part moves.
export function showroom(root: T.Group, kind: number) {
  const tint = ['#000000', '#12a78d', '#5964c6', '#237fd8', '#994aaf', '#4a83b9', '#117bad'][kind]
  const u = { tint: { value: new T.Color(tint) }, look: { value: new T.Vector2() }, flare: { value: 0 } }
  const room = place(
    root,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}
    `,
      fragmentShader: `
      varying vec2 st;
      uniform vec2 look;
      uniform float flare;
      uniform vec3 tint;
      void main(){
        vec2 q=st+look*vec2(.085,.09);
        float h=q.y-.17+.028*cos(q.x*3.);
        float x=q.x-.58+(.6*h-.16*h*h);
        float wash=.42*exp(-2.2*x*x-1.7*(h-.65)*(h-.65));
        float beam=.27*exp(-53.*x*x)+.21*exp(-140.*(x-.17)*(x-.17));
        float filaments=.045*cos(114.*x+6.*h)*exp(-18.*x*x);
        vec3 k=mix(vec3(.024,.046,.064),vec3(.085,.145,.20),h+.26);
        k+=mix(tint,vec3(.88,.91,.98),.14)*(.33*wash+max(h,0.)*.41*(beam+filaments));
        k+=vec3(.25,.3,.35)*(.19+flare*.23)*exp(-14.*abs(h));
        k+=mix(tint,vec3(.45),.25)*.24*exp(-8.*abs(h+.065));
        k+=.05*vec3(.8,.92,1.)*exp(-64.*abs(h+.014*sin(x*9.)));
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        gl_FragColor=vec4(k+(grain-.5)*.028,1.);
      }`,
    }),
  )
  room.frustumCulled = false
  room.renderOrder = -10
  const pad = place(
    root,
    new T.PlaneGeometry(7.7, 3.7),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 pos;void main(){pos=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 pos; void main(){gl_FragColor=vec4(.022,.029,.12,.57*exp(-dot(pos,pos)*18.));}',
    }),
    0,
    -1.94,
    -0.1,
  )
  pad.rotation.x = -Math.PI / 2
  return (angle: number, pitch: number, activity: number) => {
    u.look.value.set(Math.sin(angle), pitch - 0.25)
    u.flare.value = activity
    pad.visible = pitch > 0.04
  }
}
