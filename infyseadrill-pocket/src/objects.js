// Phone, cards, words, ocean block, whale: the studio's props.
import * as THREE from 'three'
import { C, roundRect, starGeometry } from './brand.js'
import { NOISE } from './glsl.js'
import { CW, CH, canvas, cards as paint, texture, word } from './ui.js'
import { clamp, ease, hash, mix, outE } from './time.js'

const planar = (shape, w, h) => { const g = new THREE.ShapeGeometry(shape, 14), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g }

export const makeStar = () => new THREE.Mesh(starGeometry(), new THREE.MeshPhysicalMaterial({ color: C.gold, metalness: 0.15, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.1, emissive: C.gold, emissiveIntensity: 0.16, envMapIntensity: 0.7 }))

// ------------------------------------------------------------------ flat plate with a moving light sweep
const plateMaterial = (map) => new THREE.ShaderMaterial({
  transparent: true, uniforms: { map: { value: map }, sweep: { value: -1 }, opacity: { value: 1 }, gain: { value: 1 }, fogK: { value: 0 }, fogC: { value: new THREE.Color() } },
  vertexShader: `varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform sampler2D map;uniform float sweep,opacity,gain,fogK;uniform vec3 fogC;varying vec2 vUv;varying vec3 vN,vV;
  void main(){vec4 c=texture2D(map,vUv);vec3 n=normalize(vN),v=normalize(vV);float d=vUv.x*.8+vUv.y*.6;
  float s=exp(-pow((d-sweep)/.10,2.)),s2=exp(-pow((d-sweep-.17)/.05,2.));vec3 leak=vec3(1.,.93,.80)*s*.75+vec3(.35,.75,1.)*s2*.5+vec3(1.,.62,.12)*exp(-pow((d-sweep+.13)/.05,2.))*.45;
  float f=pow(1.-abs(dot(n,v)),3.);gl_FragColor=vec4(c.rgb*gain+leak*(.35+.65*c.rgb)+f*.18,c.a*opacity);float q=fogK*length(vV);gl_FragColor.rgb=mix(fogC,gl_FragColor.rgb,exp(-q*q));}`,
})

export class Card {
  constructor(id, w = 2.2) {
    this.id = id; this.g = canvas(CW, CH); this.map = texture(this.g); const h = (w * CH) / CW, s = roundRect(w, h, w * 0.055)
    this.group = new THREE.Group(); this.face = new THREE.Mesh(planar(s, w, h), plateMaterial(this.map)); this.face.position.z = 0.021
    const body = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 }); body.translate(0, 0, -0.016)
    this.body = new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: 0xcfe6f6, roughness: 0.2, metalness: 0.1, transparent: true })); this.group.add(this.body, this.face); this.last = -1
  }
  draw(t, frame) { if (this.last !== frame) { this.last = frame; this.g.setTransform(1, 0, 0, 1, 0, 0); paint[this.id](this.g, t); this.map.needsUpdate = true } }
  set opacity(v) { this.face.material.uniforms.opacity.value = v; this.body.material.opacity = v; this.group.visible = v > 0.004 }
  set sweep(v) { this.face.material.uniforms.sweep.value = v }
}

export class Word {
  constructor(s, height, colour, opts = {}) {
    const { map, aspect } = word(s, colour, opts.weight, opts.face, opts.spacing); this.w = height * aspect; this.h = height
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.w, height), new THREE.ShaderMaterial({ transparent: true, depthWrite: opts.solid ?? false, uniforms: { map: { value: map }, k: { value: 0 }, o: { value: 0 }, a: { value: 1 } },
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D map;uniform float k,o,a;varying vec2 vUv;void main(){vec2 u=vUv;u.y+=(1.-k)*1.05-o*1.05;if(u.y<0.||u.y>1.)discard;vec4 c=texture2D(map,u);if(c.a<.02)discard;gl_FragColor=vec4(c.rgb,c.a*a);}` })); this.mesh.visible = false
  }
  /** Slides up out of its own baseline, then away through the top. */
  play(t, a, b) { const u = this.mesh.material.uniforms; u.k.value = outE(a, a + 0.42, t); u.o.value = b ? clamp((t - b) / 0.26) ** 2 : 0; this.mesh.visible = t > a && u.o.value < 0.999 }
}

// ------------------------------------------------------------------ phone: 1.5 x 3.1, screen faces +z
export const SW = 1.4, SH = 3.0
export class Phone {
  constructor(g) {
    this.group = new THREE.Group(); this.map = texture(g); this.g = g
    const body = new THREE.ExtrudeGeometry(roundRect(1.44, 3.04, 0.2), { depth: 0.1, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 5, curveSegments: 18 }); body.translate(0, 0, -0.135)
    const metal = new THREE.MeshPhysicalMaterial({ color: 0x16365e, metalness: 0.85, roughness: 0.26, clearcoat: 0.6 }); this.body = new THREE.Mesh(body, metal); this.body.castShadow = true
    const glass = new THREE.Mesh(planar(roundRect(1.47, 3.07, 0.215), 1, 1), new THREE.MeshBasicMaterial({ color: 0x02060c })); glass.position.z = 0.0015; this.glass = glass
    this.screen = new THREE.Mesh(planar(roundRect(SW, SH, 0.185), SW, SH), plateMaterial(this.map)); this.screen.position.z = 0.004
    this.group.add(this.body, glass, this.screen)
    for (const [y, h] of [[0.7, 0.34], [0.25, 0.2], [-0.02, 0.2]]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, h, 4, 10), metal); b.position.set(y > 0.5 ? 0.757 : -0.757, y > 0.5 ? 0.45 : y + 0.35, -0.06); this.group.add(b) }
    // the stage: y is "out of the screen", so an ocean can stand on it at any angle
    this.stage = new THREE.Group(); this.stage.rotation.x = Math.PI / 2; this.stage.position.z = 0.006; this.group.add(this.stage)
  }
}

// ------------------------------------------------------------------ ocean: a block of real-looking water with things standing in it
export const WAVE = /* glsl */ `
float wave(vec2 p,float t){float h=.5*sin(p.x*3.1+p.y*1.7+t*1.7)+.36*sin(-p.x*4.7+p.y*3.4+t*2.2)+.24*sin(p.y*6.7+p.x*2.2-t*2.8)+.13*sin(p.x*10.4+p.y*5.-t*3.6)+.09*sin(-p.x*9.+p.y*13.+t*4.4);return h*.055;}`
export class Ocean {
  constructor() {
    const N = 176, R = 64, V = 8, W = SW / 2 - 0.012, H = SH / 2 - 0.012, r = 0.175, pos = [], nor = [], v = [], idx = [], ring = []
    const pts = roundRect(W * 2, H * 2, r).getSpacedPoints(N).slice(0, N)
    for (let i = 0; i < N; i++) { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], d = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize(); ring.push([pts[i].x, pts[i].y, d.y, -d.x]) }
    for (let j = 0; j <= R; j++) for (let i = 0; i < N; i++) { const k = 1 - (1 - j / R) ** 1.35; pos.push(ring[i][0] * k, 1, ring[i][1] * k); nor.push(0, 1, 0); v.push(1) }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N), c = a + N, d = b + N; idx.push(a, c, b, b, c, d) }
    const o = pos.length / 3
    for (let j = 0; j <= V; j++) for (let i = 0; i < N; i++) { pos.push(ring[i][0], 0, ring[i][1]); nor.push(ring[i][2], 0, ring[i][3]); v.push(j / V) }
    for (let j = 0; j < V; j++) for (let i = 0; i < N; i++) { const a = o + j * N + i, b = o + j * N + ((i + 1) % N), c = a + N, d = b + N; idx.push(a, b, c, b, d, c) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('v', new THREE.Float32BufferAttribute(v, 1)); g.setIndex(idx)
    this.u = { t: { value: 0 }, level: { value: 0 }, amp: { value: 1 }, splash: { value: new THREE.Vector4(0, 0, -9, 0) }, cam: { value: new THREE.Vector3() }, legs: { value: 0 }, pipe: { value: 0 }, sun: { value: new THREE.Vector3(0.45, 0.8, -0.35).normalize() }, rigZ: { value: 0 } }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: WAVE + `attribute float v;uniform float t,level,amp;uniform vec4 splash;varying vec3 vP,vN;varying float vH;
      float hgt(vec2 p){float r=length(p-splash.xy),q=t-splash.z;float s=q>0.?splash.w*sin(r*15.-q*17.)*exp(-pow(r-q*1.15,2.)*7.-q*1.9):0.;return max(level*(1.+.0)+(wave(p,t)*amp+s)*smoothstep(0.,.2,level),.002);}
      void main(){float h=hgt(position.xz);vP=vec3(position.x,h*v,position.z);vH=h;if(normal.y>.5){float e=.012;vN=normalize(vec3(hgt(position.xz-vec2(e,0))-hgt(position.xz+vec2(e,0)),2.*e,hgt(position.xz-vec2(0,e))-hgt(position.xz+vec2(0,e))));}else vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`,
      fragmentShader: NOISE + `uniform float t,level,legs,pipe,rigZ;uniform vec3 cam,sun;varying vec3 vP,vN;varying float vH;
      float cyl(vec3 o,vec3 d,vec2 c,float r){vec2 p=o.xz-c;float a=dot(d.xz,d.xz),b=dot(p,d.xz),q=b*b-a*(dot(p,p)-r*r);if(q<0.)return 1e3;q=(-b-sqrt(q))/a;return q>0.?q:1e3;}
      vec3 volume(vec3 o,vec3 d){ // what you see looking into the block
        vec3 b=vec3(.688,0.,1.488);float tx=((d.x>0.?b.x:-b.x)-o.x)/d.x,tz=((d.z>0.?b.z:-b.z)-o.z)/d.z,ty=d.y<0.?-o.y/d.y:1e3,T=min(min(tx,tz),ty);vec3 p=o+d*T,c;
        if(ty<=min(tx,tz)){vec2 g=abs(fract(p.xz*5.)-.5);float l=smoothstep(.47,.495,max(g.x,g.y)),r=length(p.xz-vec2(0.,rigZ)),s=pow(.5+.5*sin(r*11.-t*5.),12.)*exp(-r*1.1);c=NAVY*1.6+INFY*(l*1.2+s*2.6);}
        else c=vec3(.10,.42,.70)*(.65+.35*smoothstep(0.,.4,p.y));
        float m=1e3;if(legs>0.)for(int i=0;i<4;i++){vec2 q=vec2(i<2?-.36:.36,rigZ+((i==0||i==2)?-.38:.38));m=min(m,cyl(o,d,q,.062));}
        if(m<T&&o.y+d.y*m<legs){T=m;c=vec3(.62,.74,.86);}
        if(pipe>0.){float k=cyl(o,d,vec2(0.,rigZ),.03);if(k<T){T=k;c=GOLD*1.5;}}
        vec3 tr=exp(-T*vec3(3.6,1.15,.62));vec3 sc=mix(vec3(.004,.085,.235),vec3(.02,.36,.68),clamp(o.y/.42,0.,1.));return c*tr+sc*(1.-tr);}
      vec3 studio(vec3 r){float k=smoothstep(-.1,.9,r.y);vec3 c=mix(vec3(.50,.70,.88),vec3(1.,1.,1.),k);c+=vec3(1.2)*smoothstep(.80,.86,r.y)*smoothstep(.25,.0,abs(r.x-.15));return c;}
      void main(){vec3 d=normalize(vP-cam),n=normalize(vN);bool top=vN.y>.35;vec3 col;
        if(top){vec3 q=vec3(vP.xz*9.,t*.7);float e=.05;n=normalize(n+.10*vec3(fbm(q-vec3(e,0,0))-fbm(q+vec3(e,0,0)),0.,fbm(q-vec3(0,e,0))-fbm(q+vec3(0,e,0)))/e*.32);}
        if(dot(n,d)>0.)n=-n;float f=.03+.97*pow(1.-clamp(-dot(n,d),0.,1.),5.);vec3 rf=refract(d,n,.80);col=volume(vP+rf*.001,normalize(rf));vec3 r=reflect(d,n);
        if(top){col=mix(col,studio(r),f*.85);col+=vec3(1.,.98,.94)*pow(max(dot(r,sun),0.),190.)*2.2;
          float cr=smoothstep(.055,.13,vH-level),fo=fbm(vec3(vP.xz*17.,t*.5));float a=cr*smoothstep(.45,.62,fo);
          if(legs>0.)for(int i=0;i<4;i++){vec2 k=vec2(i<2?-.36:.36,rigZ+((i==0||i==2)?-.38:.38));float l=length(vP.xz-k);a+=smoothstep(.15,.065,l+.05*(fo-.5))*.8;}
          vec2 b=vec2(.688,1.488)-abs(vP.xz);a+=smoothstep(.028,.0,min(b.x,b.y)+.02*(fo-.5))*.55;col=mix(col,vec3(.93,.98,1.),clamp(a,0.,.92));}
        else{col=mix(col,studio(r),f*.7+.03);col=mix(col,vec3(.72,.90,1.),smoothstep(.022,.004,vH-vP.y)*.8);col+=vec3(.05,.10,.14)*pow(fbm(vec3(vP.xz*6.+vP.y*2.,t*.4)),3.)*2.;}
        gl_FragColor=vec4(col,1.);}`,
    })); this.mesh.frustumCulled = false
  }
  height(x, z, t) { const s = Math.sin, a = this.u.amp.value; return this.u.level.value + a * 0.055 * (0.5 * s(x * 3.1 + z * 1.7 + t * 1.7) + 0.36 * s(-x * 4.7 + z * 3.4 + t * 2.2) + 0.24 * s(z * 6.7 + x * 2.2 - t * 2.8)) }
}

// ------------------------------------------------------------------ whale: rings threaded on a path, so the body bends with its own leap
export const whaleProfile = (u) => { const b = Math.sin(Math.PI * clamp(u * 0.985 + 0.012) ** 0.55) ** 0.8; return { up: 0.105 * b * (1 - 0.35 * u) + 0.012 + (u > 0.62 && u < 0.72 ? 0.02 * Math.sin(((u - 0.62) / 0.1) * Math.PI) : 0), dn: 0.13 * b * (1 - 0.55 * u) + 0.012, side: 0.12 * b * (1 - 0.45 * u) + 0.008 } }
export class Whale {
  constructor() {
    this.n = 44; this.m = 22; const { n, m } = this, idx = [], col = [], g = new THREE.BufferGeometry(); this.pos = new Float32Array((n * m + 24) * 3)
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const belly = Math.sin((j / m) * Math.PI * 2) < -0.35 && i / n < 0.62, groove = belly && j % 2, c = belly ? (groove ? new THREE.Color(0x8fc6e8) : new THREE.Color(0xe9f5fc)) : new THREE.Color(0x0d3f74); col.push(c.r, c.g, c.b) }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); idx.push(a, b, a + m, b, b + m, a + m) }
    const o = n * m; for (let k = 0; k < 24; k++) col.push(0.012, 0.07, 0.17); for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6], [8, 9, 10], [8, 10, 11], [12, 14, 13], [12, 15, 14]]) idx.push(o + a, o + b, o + c)
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); this.mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.8, side: THREE.DoubleSide })); this.mesh.castShadow = true; this.mesh.frustumCulled = false
  }
  /** path(s) returns a Vector3; `head` is where the nose is along it, `len` how much of it the body covers. */
  pose(path, head, len, size, t) {
    const { n, m, pos } = this, f = []
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), s = head - u * len, p = path(s), q = path(s + 0.012), dir = q.clone().sub(p).normalize(), side = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(side), w = whaleProfile(u); p.addScaledVector(up, 0.03 * size * u * u * Math.sin(t * 7 - u * 4)); f.push({ p, dir, side, up })
      for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), v = p.clone().addScaledVector(side, c * w.side * size).addScaledVector(up, d * (d > 0 ? w.up : w.dn) * size); v.toArray(pos, (i * m + j) * 3) }
    }
    let k = n * m; const at = (i, fwd, sd, u) => { const q = f[Math.round(i * (n - 1))]; q.p.clone().addScaledVector(q.dir, fwd * size).addScaledVector(q.side, sd * size).addScaledVector(q.up, u * size).toArray(pos, k++ * 3) }, fl = 0.05 * Math.sin(t * 7 - 4)
    for (const s of [1, -1]) { at(1, 0.05, 0, 0); at(1, -0.06, 0.24 * s, fl); at(1, -0.19, 0.27 * s, fl); at(1, -0.06, 0.03 * s, fl * 0.5) }
    for (const s of [1, -1]) { at(0.27, 0.07, 0.09 * s, -0.06); at(0.33, 0.0, 0.33 * s, -0.17 + fl); at(0.4, -0.06, 0.37 * s, -0.2 + fl); at(0.36, 0, 0.09 * s, -0.08) }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.computeVertexNormals()
  }
}
