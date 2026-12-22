// Points that live entirely in the vertex shader: dust that turns one picture into another, spray, and bubbles.
import * as THREE from 'three'
import { hash } from './time.js'

const DISC = `float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;`
const points = (n, attrs, uniforms, vs, fs, opts = {}) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (const k in attrs) g.setAttribute(k, new THREE.BufferAttribute(attrs[k], attrs[k].length / n))
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, transparent: true, ...opts })); p.frustumCulled = false; return p
}

/** Reads n random opaque pixels of a canvas and returns their place on a w x h plane, with their colour. */
export const samplePicture = (canvas, n, w, h, seed = 0) => {
  const W = canvas.width, H = canvas.height, d = canvas.getContext('2d').getImageData(0, 0, W, H).data, hits = []
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) hits.push(y * W + x)
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const at = hits[Math.floor(((i + hash(i + seed)) / n) * hits.length) % hits.length], x = at % W, y = (at / W) | 0
    pos.set([((x + 0.5 + 2 * hash(i + 5.5)) / W - 0.5) * w, (0.5 - (y + 0.5 + 2 * hash(i + 9.1)) / H) * h, 0], i * 3); c.setRGB(d[at * 4] / 255, d[at * 4 + 1] / 255, d[at * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3)
  }
  return { pos, col }
}

export class Dust {
  /** from/to: {pos, col}. `burst` throws the grains outwards before they gather. */
  constructor(n, from, to, { burst = 3, size = 0.02, swirl = 0.8, order = [0, 0, 0] } = {}) {
    const seed = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) seed[i] = hash(i + 3.3)
    this.u = { e: { value: 0 }, g: { value: 0 }, px: { value: 1080 }, size: { value: size }, burst: { value: burst }, swirl: { value: swirl }, alpha: { value: 1 }, order: { value: new THREE.Vector3(...order) } }
    this.points = points(n, { a: from.pos, b: to.pos, ca: from.col, cb: to.col, seed }, this.u, `attribute vec3 a,b,ca,cb;attribute vec4 seed;uniform float e,g,px,size,burst,swirl;uniform vec3 order;varying vec3 vC;varying float vK;
      void main(){float th=seed.x*6.2832,z=seed.y*2.-1.;vec3 d=vec3(sqrt(1.-z*z)*vec2(cos(th),sin(th)),z);
      float q=1.-exp(-3.2*e);vec3 p=a+d*burst*(.12+.95*pow(seed.z,.7))*q;float an=(.5+seed.w)*e*.9;p.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*p.xz;p+=.10*q*vec3(sin(e*3.+seed.x*20.),cos(e*2.6+seed.y*20.),sin(e*2.2+seed.z*20.));
      float w=clamp(.22*seed.w+.78*(dot(b,order)+.5),0.,1.);if(order==vec3(0.))w=seed.w;float k=clamp(g*2.3-1.3*w,0.,1.);k=k*k*k*(k*(6.*k-15.)+10.);vec3 t=b-p;vec3 s=normalize(cross(t,vec3(.2,1.,.4))+1e-4);p=mix(p,b,k)+s*swirl*sin(3.1416*k)*(.35+.65*seed.x)*(seed.y>.5?1.:.4);
      vC=mix(ca,cb,smoothstep(.25,.85,k));vK=k;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.,size*mix(.35+1.9*pow(seed.z,7.),1.,k)*projectionMatrix[1][1]*px*.5/-m.z);}`,
      `uniform float alpha;varying vec3 vC;varying float vK;void main(){${DISC}float l=mix(.72+.5*(1.-gl_PointCoord.y),1.,vK);gl_FragColor=vec4(vC*l,alpha);}`)
  }
}

/** Ballistic droplets. jets: [{t, at:[x,y,z], n, up, out, life}] */
export class Spray {
  constructor(jets, colours, size = 0.022, gravity = 4.2) {
    const n = jets.reduce((a, j) => a + j.n, 0), o = new Float32Array(n * 4), v = new Float32Array(n * 4), c = new Float32Array(n * 3); let i = 0
    for (const j of jets) for (let k = 0; k < j.n; k++, i++) { const a = hash(i) * 6.2832, r = j.out * (0.25 + 0.75 * hash(i + 900)), w = j.ring ?? 0.05; o.set([j.at[0] + Math.cos(a) * w, j.at[1], j.at[2] + Math.sin(a) * w, j.t + 0.12 * hash(i + 77)], i * 4); v.set([Math.cos(a) * r, j.up * (0.35 + 0.65 * hash(i + 444)), Math.sin(a) * r, (j.life ?? 1.1) * (0.6 + 0.4 * hash(i + 31))], i * 4); colours[Math.floor(hash(i + 12) * colours.length)].toArray(c, i * 3) }
    this.u = { t: { value: 0 }, px: { value: 1080 }, size: { value: size }, grav: { value: gravity } }
    this.points = points(n, { o, v, c }, this.u, `attribute vec4 o,v;attribute vec3 c;uniform float t,px,size,grav;varying vec3 vC;void main(){float q=t-o.w,k=q/v.w;vec3 p=o.xyz+v.xyz*q-vec3(0.,.5*grav*q*q,0.);vC=c;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float s=q<0.||k>1.?0.:sin(3.1416*pow(k,.35));gl_PointSize=size*s*projectionMatrix[1][1]*px*.5/-m.z;if(s<=0.)gl_Position=vec4(9.,9.,9.,1.);}`,
      `varying vec3 vC;void main(){${DISC}vec2 q=gl_PointCoord-vec2(.36,.3);gl_FragColor=vec4(vC*(.85+.25*(1.-r))+smoothstep(.16,.0,length(q))*.6,1.);}`)
  }
}

/** Bubbles or sparks filling a tall column around the camera; they repeat every `span` units, so there is always more. */
export class Stream {
  constructor(n, { r0 = 0.4, r1 = 4, span = 18, size = 0.05, glow = false, colour = [1, 1, 1] }) {
    const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = hash(i + 61.7)
    this.u = { cam: { value: 0 }, rise: { value: 0 }, px: { value: 1080 }, size: { value: size }, span: { value: span }, r: { value: new THREE.Vector2(r0, r1) }, c: { value: new THREE.Color(...colour) }, alpha: { value: 1 }, t: { value: 0 } }
    this.points = points(n, { s }, this.u, `attribute vec4 s;uniform float cam,rise,px,size,span,t;uniform vec2 r;varying float vF;void main(){float y=cam+1.-mod(cam-s.x*span-rise*(.6+.8*s.w),span);float a=s.y*6.2832+t*.4*(s.w-.5),R=mix(r.x,r.y,sqrt(s.z));vec4 m=modelViewMatrix*vec4(R*cos(a)+.06*sin(t*5.+s.x*40.),y,R*sin(a),1.);gl_Position=projectionMatrix*m;gl_PointSize=min(150.,size*(.35+1.3*s.w*s.w)*projectionMatrix[1][1]*px*.5/-m.z);vF=smoothstep(span,span*.45,-m.z)*smoothstep(.15,.9,-m.z);}`,
      glow ? `uniform vec3 c;uniform float alpha;varying float vF;void main(){${DISC}gl_FragColor=vec4(c*(1.-r*r),vF*alpha*(1.-r));}` : `uniform vec3 c;uniform float alpha;varying float vF;void main(){${DISC}float e=smoothstep(.55,.95,r)*smoothstep(1.,.93,r);float h=smoothstep(.28,.0,length(gl_PointCoord-vec2(.35,.3)));gl_FragColor=vec4(c*(.7+h),(e*.65+h*.8+.10)*vF*alpha);}`, { depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending })
  }
}
