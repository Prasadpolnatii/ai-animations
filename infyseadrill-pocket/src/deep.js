// The dive: open water, then the borehole, down to the gold. Depth runs along -y.
import * as THREE from 'three'
import { C } from './brand.js'
import { NOISE } from './glsl.js'
import { Card, Whale, Word, makeStar } from './objects.js'
import { Stream } from './particles.js'
import { T, bump, clamp, ease, hash, mix, spline } from './time.js'

export const BED = -62, GOLD = -134
const starY = (t) => spline([[9.9, 1.2], [10.3, -1.6], [11, -11], [T.bed, BED], [T.bed + 0.5, BED - 6], [T.strike, GOLD + 0.25]], t)[0]
export const depthAt = (t) => Math.round(clamp((starY(t) - 0) / GOLD) * 3500)

export class Deep {
  constructor(env) {
    const s = (this.scene = new THREE.Scene()); s.environment = env; s.environmentIntensity = 0.55; this.fog = s.fog = new THREE.FogExp2(0x05203f, 0.045); this.camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.05, 160)
    // water all around, brighter towards the surface, with shafts of light that run to the point below you
    this.sky = { inv: { value: new THREE.Matrix4() }, depth: { value: 0 }, t: { value: 0 }, asp: { value: 16 / 9 }, tan: { value: Math.tan((26 * Math.PI) / 180) } }
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.sky, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: NOISE + `varying vec2 q;uniform mat4 inv;uniform float depth,t,asp,tan;void main(){vec3 d=normalize(mat3(inv)*vec3(q.x*asp*tan,q.y*tan,-1.));float a=atan(d.z,d.x);vec3 k=vec3(cos(a)*2.6,sin(a)*2.6,0.);
        vec3 hi=mix(vec3(.10,.62,.95),vec3(.004,.10,.30),depth),lo=mix(vec3(.004,.11,.32),vec3(.001,.008,.030),depth);float u=d.y*.5+.5;vec3 c=mix(lo,hi,pow(u,1.35));
        float s=fbm(k*2.2+vec3(0.,0.,t*.25))*vn(k*7.+vec3(0.,0.,t*.6));c+=vec3(.12,.50,.80)*pow(s,1.7)*2.6*(1.-.75*depth)*smoothstep(.02,.35,1.-abs(d.y))*(.35+.65*u);
        c+=vec3(1.2,1.5,1.7)*pow(max(d.y,0.),9.)*(1.-depth);gl_FragColor=vec4(c,1.);}` })); bg.frustumCulled = false; bg.renderOrder = -10; s.add(bg)

    this.key = new THREE.DirectionalLight(0xcdeaff, 2.2); this.key.position.set(0.3, 1, 0.4); this.lamp = new THREE.PointLight(0xffb52e, 60, 26, 1.7); s.add(this.key, this.lamp)
    this.star = new THREE.Group(); this.bit = makeStar(); this.bit.material.emissiveIntensity = 0.55; this.star.rotation.x = -Math.PI / 2; this.star.add(this.bit); s.add(this.star)
    // drill string: it pays out behind the star
    const steel = new THREE.MeshPhysicalMaterial({ color: 0xd3e4f2, metalness: 0.75, roughness: 0.24, clearcoat: 0.5 }), gold = new THREE.MeshPhysicalMaterial({ color: C.gold, metalness: 0.4, roughness: 0.25, clearcoat: 1 })
    this.pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 28), steel); s.add(this.pipe)
    this.collars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.34, 28), gold, 60); this.collars.frustumCulled = false; s.add(this.collars)
    // sonar rings to fly through
    const neon = (c, k) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k) }); this.rings = new THREE.Group(); const thin = new THREE.TorusGeometry(3.3, 0.022, 8, 120), arc = new THREE.TorusGeometry(3.05, 0.045, 8, 40, 0.9)
    const sky = new THREE.Color(0.03, 0.75, 1.9)
    for (let y = -6, i = 0; y > GOLD + 4; y -= 5.5, i++) { if (Math.abs(y - BED) < 3) continue; const g = new THREE.Group(), inside = y < BED, k = inside ? 0.68 : 1, m = new THREE.Mesh(thin, neon(i % 3 ? sky : C.gold, i % 3 ? 1.5 : 2.4)); g.add(m); for (let j = 0; j < 3; j++) { const a = new THREE.Mesh(arc, neon(i % 3 ? C.gold : sky, 2)); a.rotation.z = (j * Math.PI * 2) / 3 + i; g.add(a) } g.rotation.x = Math.PI / 2; g.position.y = y; g.scale.setScalar(k); this.rings.add(g) } s.add(this.rings)
    // cards that fell in with the star
    const spots = [['code', -13, 2.2, 1.7], ['sea', -20.5, 0.35, 1.85], ['twin', -28, 3.75, 1.8], ['rpm', -44.5, 1.1, 1.75], ['sea', -51, 3.1, 1.75], ['rock', BED - 13, 2.75, 1.25], ['deep', BED - 25, 0.35, 1.25], ['rpm', BED - 38, 3.6, 1.25], ['code', BED - 50, 1.2, 1.25]]
    this.cards = spots.map(([id, y, a, r], i) => { const c = new Card(id, y < BED ? 1.65 : 2.5); c.group.position.set(Math.cos(a) * r, y, -Math.sin(a) * r); c.base = [y, i]; c.face.material.uniforms.gain.value = 1.05; s.add(c.group); return c })
    this.words = [[-34, '1,000 m'], [-55, '1,500 m'], [BED - 31, '2,500 m'], [GOLD + 20, '3,000 m']].map(([y, w], i) => { const k = new Word(w, y < BED ? 0.95 : 1.5, i % 2 ? '#ffc23d' : '#ffffff', { solid: true }); k.mesh.position.set(i % 2 ? 1.15 : -1.25, y, i % 2 ? 1.0 : 1.15); if (y < BED) k.mesh.position.multiply(new THREE.Vector3(0.8, 1, 0.8)); k.mesh.rotation.x = -Math.PI / 2; k.y = y; s.add(k.mesh); return k })
    this.whale = new Whale(); this.whale.mesh.material.color.setRGB(2.6, 2.4, 2.1); this.whale.mesh.material.emissive.set(0x06325c); s.add(this.whale.mesh)
    // a school of fish turning around the pipe
    const f = new THREE.ConeGeometry(0.07, 0.42, 5); f.scale(0.5, 1, 1); f.rotateX(Math.PI / 2); const tail = new THREE.ConeGeometry(0.075, 0.14, 4); tail.scale(0.3, 1, 1); tail.rotateX(-Math.PI / 2); void tail
    this.fish = new THREE.InstancedMesh(f, new THREE.MeshPhysicalMaterial({ color: 0x3fb2f0, metalness: 0.1, roughness: 0.35, emissive: 0x0a78c4, emissiveIntensity: 0.5 }), 260); this.fish.frustumCulled = false; s.add(this.fish)
    // sea bed with a lit mouth
    const bedMat = (inside) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: (this.rock ??= { t: { value: 0 }, lamp: { value: new THREE.Vector3() }, fogC: { value: new THREE.Color() }, fogK: { value: 0.045 } }), vertexShader: 'varying vec3 vP,vV;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 m=viewMatrix*w;vV=m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader: NOISE + `varying vec3 vP,vV;uniform float t,fogK;uniform vec3 lamp,fogC;
        float bump(vec3 p){return ${inside ? 'fbm(p*vec3(1.5,1.0,1.5))+.35*vn(vec3(p.xz*4.5,p.y*2.6))' : 'fbm(p*.9)+.5*fbm(p*2.4)'};}
        void main(){vec3 n=${inside ? 'normalize(vec3(-vP.x,0.,-vP.z))' : 'vec3(0.,1.,0.)'};float e=.06;float h=bump(vP);vec3 g=vec3(bump(vP+vec3(e,0,0))-h,bump(vP+vec3(0,e,0))-h,bump(vP+vec3(0,0,e))-h)/e;n=normalize(n-g*.55);
        ${inside ? `float deep=clamp((${BED.toFixed(1)}-vP.y)/${(BED - GOLD).toFixed(1)},0.,1.);float y=vP.y*.32+1.1*fbm(vP*.5);float b=fract(y),id=floor(y);float r=h31(vec3(id,3.,7.));
        vec3 c=mix(vec3(.008,.040,.120),vec3(.004,.17,.44),r*r);c=mix(c,vec3(.004,.165,.62),step(.80,r)*.55);c*=.55+.7*h;c*=1.-.5*smoothstep(.10,.0,b);
        float v=abs(vn(vP*vec3(1.5,.55,1.5)+1.6*vn(vP*.7))-.5);float vein=smoothstep(.030,.004,v)*smoothstep(.30,.95,deep+.30*vn(vP*.6));
        float hx=fract((atan(vP.z,vP.x)/6.2832+vP.y*.09)*2.);float line=smoothstep(.022,.0,abs(hx-.5));` : `vec3 c=mix(vec3(.005,.055,.19),vec3(.02,.21,.55),h*h*1.3);float vein=0.,line=smoothstep(.10,.0,abs(length(vP.xz)-2.38))*1.6;`}
        vec3 L=lamp-vP;float d2=dot(L,L);float df=max(dot(n,normalize(L)),0.);vec3 V=normalize(-vP+cameraPosition);float sp=pow(max(dot(n,normalize(normalize(L)+V)),0.),24.);
        vec3 col=c*(.16+.22*max(n.y,0.))+(c*1.5*df+vec3(.16,.11,.05)*sp)*vec3(1.3,1.02,.98)*9./(4.+d2);
        col+=GOLD*vein*(.55+1.1*exp(-d2*.05))+GOLD*sp*vein;col+=vec3(.02,.60,1.6)*line*(.55+.45*sin(vP.y*1.6-t*18.));
        float q=fogK*length(vV);col=mix(fogC,col,exp(-q*q));gl_FragColor=vec4(col,1.);}` })
    const hole = new THREE.Mesh(new THREE.RingGeometry(2.3, 60, 90, 1), bedMat(false)); hole.rotation.x = -Math.PI / 2; hole.position.y = BED; s.add(hole)
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, BED - GOLD, 72, 1, true), bedMat(true)); bore.position.y = (BED + GOLD) / 2; s.add(bore)
    // the gold itself, a sun at the bottom of the well
    this.sun = { t: { value: 0 }, k: { value: 0 } }; const sun = new THREE.Mesh(new THREE.CircleGeometry(2.42, 64), new THREE.ShaderMaterial({ uniforms: this.sun, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + `varying vec2 q;uniform float t,k;void main(){float r=length(q);vec3 p=vec3(q*2.2,1.);float v=abs(vn(p+2.*vn(p*.7))-.5);float c=smoothstep(.10,.0,v);float f=fbm(p*1.6);vec3 col=GOLD*(.35+f)*1.1+vec3(1.,.72,.25)*c*(1.2+k*5.)+vec3(1.,.8,.4)*exp(-r*1.6)*(.8+k*6.);gl_FragColor=vec4(col*(.6+.4*k)+k*k*2.,1.);}` })); sun.rotation.x = -Math.PI / 2; sun.position.y = GOLD; s.add(sun)
    // broken rock, bubbles, sparks
    this.chips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.2 }), 150); this.chips.frustumCulled = false; s.add(this.chips); const col = new THREE.Color(); for (let i = 0; i < 150; i++) this.chips.setColorAt(i, col.set(i % 4 ? [0x123f6b, 0x2a6ea6, 0x0c2a4c][i % 3] : 0xf0a300))
    this.bubbles = new Stream(900, { r0: 0.35, r1: 4.2, span: 17, size: 0.13, colour: [0.75, 0.94, 1] }); this.sparks = new Stream(900, { r0: 0.2, r1: 2.1, span: 15, size: 0.05, glow: true, colour: [3.2, 1.6, 0.3] }); s.add(this.bubbles.points, this.sparks.points)
    this.bubbles.points.material.depthWrite = true; this.bubbles.points.renderOrder = 5; this.o = new THREE.Object3D()
  }

  /** Camera only, so the lens can ask where it was a moment ago. */
  aim(t) {
    const y = starY(t), inside = ease(T.bed - 0.12, T.bed + 0.25, t), cam = this.camera
    // level with the pipe at first, then over the top and straight down after the star
    const tip = ease(10.2, 11.15, t), lead = mix(2.0, mix(6.4, 4.7, inside), tip) - 1.9 * ease(T.strike - 0.9, T.strike, t), a = mix(1.25, 0.9 + (t - 11) * 0.62, tip), R = mix(4.3, mix(1.35, 1.12, inside), tip) * (1 - 0.72 * ease(T.strike - 1.1, T.strike, t)), shake = inside * 0.014 + 0.05 * bump(t - T.bed, 0.14)
    cam.position.set(Math.cos(a) * R, mix(-1.1, y + lead, tip) + shake * Math.sin(t * 91), Math.sin(a) * R); cam.rotation.order = 'YXZ'
    cam.rotation.set(mix(-0.02, -Math.PI / 2 + 0.17 * Math.sin(a) , tip) + shake * Math.sin(t * 77), mix(Math.PI / 2 - a, 0, tip), mix(0, 0.17 * Math.cos(a) + 0.1 * Math.sin(t * 1.3), tip) + shake * Math.sin(t * 63)); cam.fov = 50 + 16 * tip + 12 * bump(t - T.bed, 0.5) + 10 * ease(T.strike - 0.8, T.strike, t); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
  }

  update(t, frame) {
    this.aim(t); const y = starY(t), inside = ease(T.bed - 0.12, T.bed + 0.25, t), depth = clamp(-y / 62), cam = this.camera, o = this.o
    this.sky.inv.value.copy(cam.matrixWorld); this.sky.depth.value = depth * 0.92; this.sky.t.value = t; this.sky.tan.value = Math.tan((cam.fov * Math.PI) / 360)
    this.fog.color.setRGB(mix(0.008, 0.001, depth), mix(0.19, 0.022, depth), mix(0.52, 0.095, depth)); this.fog.density = mix(0.042, 0.05, inside); this.rock.fogC.value.copy(this.fog.color); this.rock.fogK.value = this.fog.density; this.rock.t.value = t
    this.star.position.set(0, y, 0); this.star.scale.setScalar(mix(0.85, 1.25, inside)); this.bit.rotation.z = -(t - 10) * mix(5, 15, inside); this.lamp.position.set(0, y + 0.9, 0); this.lamp.intensity = 34 + 16 * inside + 160 * ease(T.strike - 0.5, T.strike, t); this.rock.lamp.value.copy(this.lamp.position)
    const top = Math.max(cam.position.y + 6, 4); this.pipe.scale.y = top - y; this.pipe.position.y = (top + y) / 2; this.pipe.rotation.y = this.bit.rotation.z
    for (let i = 0; i < 60; i++) { o.position.set(0, Math.floor(top / 3) * 3 - i * 3 - 0.4, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(o.position.y > y + 0.2 ? 1 : 0.0001); o.updateMatrix(); this.collars.setMatrixAt(i, o.matrix) } this.collars.instanceMatrix.needsUpdate = true
    for (const r of this.rings.children) { r.visible = Math.abs(r.position.y - cam.position.y) < 48; r.rotation.z = t * 0.5 + r.position.y }
    for (const c of this.cards) { const [cy, i] = c.base, d = cam.position.y - cy; c.group.visible = d > -0.2 && d < 46; if (!c.group.visible) continue; c.group.position.y = cy + 0.12 * Math.sin(t * 2 + i); const p = c.group.position; c.group.rotation.set(-Math.PI / 2 + 0.16 * (p.z > 0 ? -1 : 1), 0.2 * (p.x > 0 ? -1 : 1), 0.1 * Math.sin(t * 1.7 + i * 2)); c.sweep = mix(1.9, -0.4, clamp((d - 3) / 9)); const u = c.face.material.uniforms; u.fogK.value = this.fog.density; u.fogC.value.copy(this.fog.color); c.draw(t, frame) }
    for (const w of this.words) { const d = cam.position.y - w.y; w.mesh.visible = d > 1.4 && d < 30; const u = w.mesh.material.uniforms; u.k.value = 1 - ease(17, 25, d); u.a.value = ease(1.6, 4.6, d) }
    // the whale crosses under the camera, close enough to touch
    const w = (t - 10.9) / 1.0; this.whale.mesh.visible = w > 0 && w < 1.5; if (this.whale.mesh.visible) this.whale.pose((q) => new THREE.Vector3(-9 + 19 * q, -29.5 + 3.5 * Math.sin(q * 2.6), 4.6 - 1.2 * Math.sin(q * 3)), w * 1.0, 0.36, 7.0, t)
    for (let i = 0; i < 260; i++) { const k = hash(i), a2 = k * 6.2832 + t * (1.1 + 0.4 * hash(i + 9)), r = 1.7 + 1.9 * hash(i + 40); o.position.set(Math.cos(a2) * r, -47 - 9 * hash(i + 80) + 0.3 * Math.sin(t * 3 + i), Math.sin(a2) * r); o.rotation.set(0.2 * Math.sin(t * 9 + i), -a2, 0); o.scale.setScalar(0.7 + 0.7 * hash(i + 7)); o.updateMatrix(); this.fish.setMatrixAt(i, o.matrix) } this.fish.instanceMatrix.needsUpdate = true; this.fish.visible = t > 11.5 && t < 13.2
    this.chips.visible = t > T.bed - 0.1; if (this.chips.visible) { for (let i = 0; i < 150; i++) { const q = ((t * (0.9 + 0.5 * hash(i + 2)) + hash(i)) % 1), a2 = hash(i + 5) * 6.2832 + q * 1.5, r = 0.35 + 1.75 * Math.sqrt(q) * (0.5 + 0.5 * hash(i + 11)); o.position.set(Math.cos(a2) * r, y + 0.2 + q * 6, Math.sin(a2) * r); o.rotation.set(t * 5 + i, t * 7 + i * 2, 0); o.scale.setScalar((0.35 + 0.9 * hash(i + 21)) * Math.min(1, q * 6) * (1 - 0.65 * q)); o.updateMatrix(); this.chips.setMatrixAt(i, o.matrix) } this.chips.instanceMatrix.needsUpdate = true }
    for (const s of [this.bubbles, this.sparks]) { s.u.cam.value = cam.position.y; s.u.rise.value = t * 2.5; s.u.t.value = t } this.bubbles.u.alpha.value = 1 - inside; this.sparks.u.alpha.value = inside; this.bubbles.points.visible = inside < 1; this.sparks.points.visible = inside > 0
    this.sun.t.value = t; this.sun.k.value = ease(T.strike - 0.55, T.strike, t)
  }
}
