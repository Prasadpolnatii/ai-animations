// InfySeadrill: "An ocean in your pocket". Everything is a function of time, so any frame can be drawn alone.
import * as THREE from 'three'
import { C, GLYPHS, HEX, STAR, glyphShape, roundRect } from './brand.js'
import { Deep, depthAt } from './deep.js'
import { NOISE } from './glsl.js'
import { Card, Ocean, Phone, SH, SW, Whale, Word, makeStar } from './objects.js'
import { Dust, Spray, samplePicture } from './particles.js'
import { Rig } from './rig.js'
import { PH, PW, canvas, homeScreen, lockScreen, starPath, texture } from './ui.js'
import { T, bump, clamp, ease, hash, inE, mix, outE, spline, spring } from './time.js'

const V3 = THREE.Vector3, RIGZ = -0.42, BASE = -0.72
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1920), H = Math.round((W * 9) / 16), SUB = +(q.get('sub') || 6), FPS = 60, SHUTTER = 0.7

await Promise.all([['Space Grotesk', '700'], ['Space Grotesk', '600'], ['Space Grotesk', '500'], ['Inter', '500'], ['Inter', '600'], ['JetBrains Mono', '600']].map(([f, w]) => document.fonts.load(`${w} 40px "${f}"`)))

const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
gl.setPixelRatio(1); gl.setSize(W, H); gl.shadowMap.enabled = true; gl.localClippingEnabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.autoClear = false; document.body.append(gl.domElement)

// ------------------------------------------------------------------ a photo studio to reflect: white room, soft boxes, blue floor
const env = (() => {
  const s = new THREE.Scene(), box = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=normalize(p).y;gl_FragColor=vec4(mix(vec3(.10,.26,.44),vec3(.80,.90,1.),smoothstep(-.5,.7,y)),1.);}' })))
  box(14, 8, 0, 16, 2, 7); box(5, 16, -17, 5, 6, 5); box(4, 14, 17, 4, 3, 4); box(16, 3, 0, 5, 19, 3)
  return new THREE.PMREMGenerator(gl).fromScene(s, 0.02).texture
})()

// ------------------------------------------------------------------ studio scene
const S = new THREE.Scene(); S.environment = env; S.environmentIntensity = 0.62
const cam = new THREE.PerspectiveCamera(28, W / H, 0.05, 80)
const sky = { k: { value: 0 }, deep: { value: 0 }, asp: { value: W / H }, c: { value: new THREE.Vector2() } }
const wall = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: sky, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader: NOISE + 'varying vec2 q;uniform float k,deep,asp;uniform vec2 c;void main(){vec2 p=(q-c)*vec2(asp,1.);float r=length(p);vec3 sky=mix(vec3(1.),vec3(.36,.70,.93),smoothstep(.15,2.1,r)*.9);vec3 blue=mix(vec3(.055,.50,.90),vec3(.0030,.085,.27),smoothstep(.0,2.0,r));gl_FragColor=vec4(mix(mix(vec3(1.),sky,k),blue,deep),1.);}' }))
wall.frustumCulled = false; wall.renderOrder = -10; S.add(wall)
const sun = new THREE.DirectionalLight(0xfff6e8, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 14 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3; S.add(sun, sun.target)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: 0x06284d, opacity: 0.3, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor)

const screen = canvas(PW, PH), turn = new THREE.Group(), phone = new Phone(screen); turn.add(phone.group); S.add(turn)
const ocean = new Ocean(), rig = new Rig(), whale = new Whale(); rig.group.position.z = RIGZ; ocean.u.rigZ.value = RIGZ; phone.stage.add(ocean.mesh, rig.group, whale.mesh)
const blues = [new THREE.Color(0xffffff), new THREE.Color(0x9bd8f7), new THREE.Color(0x38a6e2), C.infy]
const clip = new THREE.Plane(); whale.mesh.material.clippingPlanes = [clip]
const L = 0.42, spray = new Spray([
  { t: T.flood + 0.12, at: [0, 0.1, 0], n: 260, up: 2.6, out: 0.9, ring: 0.4 },
  ...[[-0.36, -0.38], [0.36, -0.38], [0.36, 0.38], [-0.36, 0.38]].map(([x, z]) => ({ t: T.legs + 0.03, at: [x, L, z + RIGZ], n: 45, up: 1.9, out: 0.5 })),
  { t: T.whale + 0.12, at: [0, L, 0.42], n: 260, up: 3.1, out: 0.65, ring: 0.1 }, { t: T.whale + 1.0, at: [0, L, 1.2], n: 330, up: 3.3, out: 0.8, ring: 0.12 }, { t: T.dive - 0.13, at: [0.0, L, 0.62], n: 420, up: 3.6, out: 0.9, ring: 0.08 },
], blues); phone.stage.add(spray.points)

const words = [['Put an', 0.56, HEX.infy, -2.12, 0.3, T.w1, T.tapIcon - 0.3], ['ocean', 0.94, HEX.navy, -2.12, -0.4, T.w2, T.tapIcon - 0.22], ['in your', 0.56, HEX.infy, 2.12, 0.3, T.w3, T.tapIcon - 0.26], ['pocket.', 0.94, HEX.navy, 2.12, -0.4, T.w4, T.tapIcon - 0.18]].map(([s, h, c, x, y, a, b]) => { const w = new Word(s, h, c); w.mesh.position.set(x, y, 0); w.a = a; w.b = b; S.add(w.mesh); return w })
const star = makeStar(); star.castShadow = true; S.add(star)

const deck = ['code', 'sea', 'twin', 'rpm'].map((id) => { const c = new Card(id, 1.5); S.add(c.group); return c })
const button = new THREE.Group(), pill = (() => { // "Start drilling"
  const g = canvas(1200, 330); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 330); const l = g.createLinearGradient(0, 0, 0, 330); l.addColorStop(0, 'rgba(1,119,189,0)'); l.addColorStop(1, 'rgba(1,119,189,.16)'); g.fillStyle = l; g.fillRect(0, 0, 1200, 330)
  g.fillStyle = HEX.navy; g.beginPath(); g.arc(166, 165, 92, 0, 7); g.fill(); starPath(g, 166, 168, 62); g.fillStyle = HEX.gold; g.fill(); g.fillStyle = HEX.navy; g.font = '700 126px "Space Grotesk"'; g.letterSpacing = '-4px'; g.textAlign = 'left'; g.fillText('Start drilling', 306, 208)
  const body = new THREE.ExtrudeGeometry(roundRect(2.0, 0.55, 0.27), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 20 }); body.translate(0, 0, -0.13); const f = new THREE.ShapeGeometry(roundRect(2.0, 0.55, 0.27), 24), p = f.attributes.position; for (let i = 0; i < p.count; i++) f.attributes.uv.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / 0.55 + 0.5)
  const face = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ map: texture(g) })); face.position.z = 0.002; const m = new THREE.Mesh(body, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 1 })); button.add(m, face); button.face = face.material; button.body = m.material; S.add(button); return button
})()
const ripple = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 90), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); S.add(ripple)

// ------------------------------------------------------------------ the lockup, drawn flat in the logo's own pixels
const LW = 2880, LH = 1620, VW = 7.0918, VH = VW * 9 / 16, K = 4.95 / 1641, CX = 1023.5, CY = 152, lg = canvas(LW, LH), logoMap = texture(lg), sc = LW / VW * K
const bez = (p, n = 14) => { const o = [p[0]]; for (let i = 0; i + 3 < p.length; i += 3) for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; o.push([0, 1].map((c) => u * u * u * p[i][c] + 3 * u * u * t * p[i + 1][c] + 3 * u * t * t * p[i + 2][c] + t * t * t * p[i + 3][c])) } return o }
const ESS = bez([[116, 193], [100, 207], [82, 213], [64, 213], [36, 213], [16, 196], [16, 170], [16, 134], [50, 124], [68, 116], [92, 106], [114, 96], [114, 60], [114, 30], [90, 14], [60, 14], [38, 14], [20, 20], [6, 34]])
const at = { squeeze: 22.12, join: 22.55, sea: 22.52, drill: [22.62, 22.7, 22.78, 22.86, 22.94] }
const glyph = (id, dx = 0, dy = 0, sx = 1, sy = 1, ox = 0) => { lg.beginPath(); for (const s of GLYPHS[id]) { s.forEach((p, i) => { const x = ox + (p[0] - ox) * sx + dx, y = p[1] * sy + dy; i ? lg.lineTo(x, y) : lg.moveTo(x, y) }); lg.closePath() } }
const drawLogo = (t) => {
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, LW, LH); const u = clamp((t - at.squeeze) / (at.join - at.squeeze)), room = 1 - u * u * (2.5 * u - 1.5), off = 461 * room, shift = mix(CX - 757, 0, ease(at.squeeze, at.join + 0.1, t))
  lg.setTransform(sc, 0, 0, -sc, LW / 2 + (shift - CX) * sc, LH / 2 + CY * sc); lg.fillStyle = HEX.infy; glyph('I'); lg.fill('evenodd'); glyph('n'); lg.fill('evenodd')
  // f and y share one outline in the logo; the word "Infosys" opens it along the seam
  const seam = (f) => { lg.beginPath(); const g = f ? [[300, 420], [620, 420], [620, 241], [f ? 552 : 533, 241], [552, 203], [521, 203], [521, -200], [300, -200]] : [[900, 420], [620, 420], [620, 241], [533, 241], [521, 203], [521, -200], [900, -200]]; g.forEach((p, i) => (i ? lg.lineTo(...p) : lg.moveTo(...p))); lg.closePath(); lg.clip() }
  if (room < 0.004) { glyph('fy'); lg.fill('evenodd') } else {
    lg.save(); seam(true); glyph('fy'); lg.fill('evenodd'); lg.restore(); lg.save(); lg.translate(off, 0); seam(false); glyph('fy'); lg.fill('evenodd'); lg.restore()
    const w = Math.max(room, 0.02), a = clamp((room - 0.08) * 7); lg.globalAlpha = a; lg.beginPath(); lg.ellipse(565 + 123 * w, 112, 108 * w, 117, 0, 0, 7); lg.ellipse(565 + 123 * w, 112, 74 * w, 91, 0, 0, 7); lg.fill('evenodd'); lg.strokeStyle = HEX.infy; lg.lineWidth = 31
    for (const x of [565 + 261 * room, 716 + off + 13 * room]) { lg.save(); lg.translate(x, 0); lg.scale(w, 1); lg.beginPath(); ESS.forEach((p, i) => (i ? lg.lineTo(...p) : lg.moveTo(...p))); lg.restore(); lg.stroke() } lg.globalAlpha = 1
  }
  // Sea: water rises inside the letters
  const s = outE(at.sea, at.sea + 0.75, t); if (s > 0) { lg.save(); lg.beginPath(); lg.moveTo(700, -20); for (let x = 700; x <= 1290; x += 8) lg.lineTo(x, mix(-30, 292, s) + 22 * (1 - s * 0.97) * Math.sin(x / 40 + t * 13)); lg.lineTo(1290, -20); lg.closePath(); lg.clip(); lg.fillStyle = HEX.navy; for (const id of ['S', 'e', 'a']) { glyph(id); lg.fill('evenodd') } lg.restore() }
  // drill: each letter is driven down into place
  ;['d', 'r', 'i', 'l1', 'l2'].forEach((id, i) => { const e = t - at.drill[i]; if (e < -0.14) return; const y = e < 0 ? 900 * (1 - ((e + 0.14) / 0.14) ** 2) : 0, w = e > 0 ? Math.exp(-10 * e) * Math.sin(30 * e) : 0; lg.fillStyle = HEX.navy; glyph(id, 0, y, 1, 1 - 0.13 * w); lg.fill('evenodd') })
  const z = t - T.dock; if (z > 0.05) { lg.fillStyle = HEX.gold; glyph('star'); lg.fill('evenodd') }
}
const logo = new THREE.Mesh(new THREE.PlaneGeometry(VW, VH), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: logoMap }, sweep: { value: -1 }, o: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform float sweep,o;varying vec2 u;void main(){vec4 c=texture2D(map,u);float s=exp(-pow((u.x+u.y*.35-sweep)/.035,2.));gl_FragColor=vec4(mix(c.rgb,vec3(1.),s*.55),c.a*o);}' })); S.add(logo)
const starHome = new V3((STAR.x - CX) * K, (STAR.y - CY) * K, 0)

// ------------------------------------------------------------------ dust: gold -> phone, phone -> Infosys
const N1 = 34000, N2 = 34000
const pic = canvas(480, 1004); { lockScreen(screen, 18.9, 0); pic.fillStyle = '#0d2747'; pic.beginPath(); pic.roundRect(0, 0, 480, 1004, 78); pic.fill(); pic.save(); pic.beginPath(); pic.roundRect(14, 14, 452, 976, 66); pic.clip(); pic.drawImage(screen.canvas, 14, 14, 452, 976); pic.restore() }
const phonePic = samplePicture(pic.canvas, N1, 1.51, 3.11), spark = { pos: new Float32Array(N1 * 3), col: new Float32Array(N1 * 3) }
for (let i = 0; i < N1; i++) { const r = 0.25 * Math.cbrt(hash(i)), a = hash(i + 1) * 6.28, z = hash(i + 2) * 2 - 1, k = Math.sqrt(1 - z * z); spark.pos.set([r * k * Math.cos(a), r * k * Math.sin(a), r * z], i * 3); const h = hash(i + 8); (h < 0.62 ? C.gold : h < 0.86 ? C.infy : C.navy).toArray(spark.col, i * 3) }
const dust1 = new Dust(N1, spark, phonePic, { burst: 2.7, size: 0.026, swirl: 1.5, order: [0, 0.3, 0] }); S.add(dust1.points)
drawLogo(21.9); const wordPic = samplePicture(lg.canvas, N2, VW, VH, 50), dust2 = new Dust(N2, samplePicture(pic.canvas, N2, 1.51, 3.11, 7), wordPic, { burst: 0.8, size: 0.017, swirl: 0.9, order: [0.27, 0, 0] }); S.add(dust2.points)
for (const d of [dust1, dust2, spray]) d.u.px.value = H
const deep = new Deep(env); for (const s of [deep.bubbles, deep.sparks]) s.u.px.value = H

// ------------------------------------------------------------------ depth read-out, drawn over the dive
const hud = canvas(760, 250), hudMap = texture(hud), over = new THREE.Scene(), flat = new THREE.OrthographicCamera(0, 1920, 1080, 0, -1, 1), hudMesh = new THREE.Mesh(new THREE.PlaneGeometry(608, 200), new THREE.MeshBasicMaterial({ map: hudMap, transparent: true, depthTest: false })); hudMesh.position.set(96 + 304, 150, 0); over.add(hudMesh)
const drawHud = (t) => { const v = depthAt(t), k = ease(10.7, 11.1, t) * (1 - ease(16.6, 16.9, t)); hudMesh.material.opacity = k; hudMesh.visible = k > 0; hud.clearRect(0, 0, 760, 250); hud.textAlign = 'left'; hud.font = '600 34px Inter'; hud.letterSpacing = '1px'; hud.fillStyle = 'rgba(255,255,255,.75)'; hud.fillText('Depth', 8, 44); hud.font = '700 142px "Space Grotesk"'; hud.letterSpacing = '-5px'; hud.fillStyle = '#fff'; const s = v.toLocaleString('en-US'); hud.fillText(s, 0, 172); const w = hud.measureText(s).width; hud.font = '700 62px "Space Grotesk"'; hud.letterSpacing = '0px'; hud.fillStyle = '#ffc23d'; hud.fillText('m', w + 14, 172); hud.fillStyle = 'rgba(255,255,255,.22)'; hud.beginPath(); hud.roundRect(6, 212, 620, 12, 6); hud.fill(); hud.fillStyle = HEX.gold; hud.beginPath(); hud.roundRect(6, 212, Math.max(12, (620 * v) / 3500), 12, 6); hud.fill(); hudMap.needsUpdate = true }

// ------------------------------------------------------------------ choreography
const CAM = [ // time, position, target
  [0, -1.95, 0.25, 6.4, -2.05, 0.2, 0], [1.0, -1.85, 0.12, 6.5, -1.95, 0.12, 0], [1.95, 0, 0, 8.1, 0, 0, 0], [2.7, 0.12, 0, 7.8, 0, 0, 0], [3.15, 0, 0.1, 7.4, 0, 0.05, 0], [3.95, 1.7, 2.3, 5.2, 0, -0.5, 0], [4.6, 2.7, 1.5, 4.7, 0, -0.36, 0],
  [5.3, 3.5, 1.05, 4.9, 0, -0.12, 0], [6.4, 3.3, 0.85, 5.9, 0, 0.2, 0], [7.4, 0.6, 1.3, 8.0, 0, 0.18, 0], [8.4, -1.9, 1.5, 7.9, 0, 0.16, 0], [9.3, -2.3, 1.35, 7.3, 0, 0.1, 0], [9.75, -1.9, 0.9, 5.2, 0.05, 0.0, 0.1], [10.12, -0.95, 0.02, 1.75, 0.1, -0.42, -0.1], [10.5, -0.7, -0.35, 1.15, 0.1, -0.5, -0.2],
]
const BACK = [[T.strike, 0, 0, 5.6, 0, 0, 0], [18.7, 0, 0, 8.0, 0, 0, 0], [19.35, 0.1, 0, 7.3, 0, 0, 0], [20.1, 0, -0.1, 3.95, 0, -0.1, 0], [20.75, 0, -0.1, 3.8, 0, -0.1, 0], [21.6, 0, 0, 8.2, 0, 0, 0], [T.dock, 0, 0, 8.0, 0, 0, 0], [T.end, 0, 0, 7.72, 0, 0, 0]]
const STARS = [ // time, x, y, z, size (world)
  [0, -4.5, 1.7, 1.6, 0.9], [0.42, -2.1, 1.0, 0.2, 0.62], [1.1, -2.1, 1.06, 0.2, 0.6], [1.5, -0.15, 1.35, 0.9, 0.42], [2.1, 1.25, 1.1, 0.75, 0.42], [2.7, 0.75, 0.62, 1.1, 0.42], [T.tapIcon, 0.02, 0.12, 0.2, 0.4], [3.35, 0.35, 0.75, 1.0, 0.42], // from here on relative to the camera's own right / up / towards
  [4.1, 1.1, 0.95, 0.5, 0.4], [4.8, -1.15, 0.95, 0.5, 0.38], [5.5, 1.15, 1.0, 0.3, 0.36], [6.2, -1.1, 1.05, 0.3, 0.36], [6.9, 0.95, 1.15, 0.5, 0.34], [7.6, 0.75, 1.2, 0.5, 0.32], [8.2, 0.95, 0.5, 1.4, 0.34],
]
const HOME = [[20.72, -0.458, -0.107, 0.12], [20.95, -1.3, -0.75, 1.0], [21.35, -2.25, 0.35, 0.8], [21.75, -1.6, 1.3, 0.9], [22.2, 0.2, 1.42, 0.8], [22.6, 1.35, 1.45, 0.5], [22.86, starHome.x, 1.22, 0.15]]
const v = new V3(), v2 = new V3(), right = new V3(), up = new V3(), fwd = new V3()

const studio = (t, frame, j) => {
  const late = t >= T.strike, k = spline(late ? BACK : CAM, t); cam.position.set(k[0], k[1], k[2]); cam.up.set(0, 1, 0); cam.lookAt(k[3], k[4], k[5]); if (!late) cam.rotateZ(0.05 * Math.sin(t * 1.1) * ease(3.2, 4.2, t)); cam.updateMatrixWorld()
  cam.matrixWorld.extractBasis(right, up, fwd)
  sky.k.value = late ? 0.55 * bump(t - 20.1, 0.8) : ease(3.05, 4.3, t); sky.deep.value = late ? 0 : ease(6.7, 7.5, t); sky.c.value.set(0, late ? 0 : -0.05)
  // phone: rises spinning, lies back when the star taps it, comes home from the dust, spins off again
  const tilt = late ? 0 : ease(3.1, 4.05, t), rise = spring(t - T.phone, 7.5, 5), yaw = late ? mix(0, Math.PI * 2.5, inE(20.72, 21.12, t)) + 0.35 * (1 - ease(18.6, 19.5, t)) : (1 - outE(T.phone, T.phone + 1.0, t)) * -Math.PI * 1.7 + 0.14 * Math.sin((t - 2) * 1.4) * (1 - tilt)
  turn.visible = late ? t > 18.35 && t < 21.1 : t > T.phone - 0.02; turn.position.set(0, late ? 0 : mix(mix(-4.2, 0, rise), BASE, tilt), 0); turn.rotation.y = yaw + tilt * mix(0.5, 1.28, ease(4, 8.5, t)); phone.group.rotation.x = -tilt * Math.PI / 2 + (late ? 0 : 0.05 * Math.sin(t * 2) * (1 - tilt)); turn.scale.setScalar(late ? 1 - 0.75 * inE(20.8, 21.1, t) : 1)
  const press = bump(t - T.tapIcon - 0.05, 0.09); if (!late) phone.group.position.z = -0.12 * press; phone.stage.visible = !late && t > T.flood - 0.35
  if (frame !== studio.last) { studio.last = frame; screen.setTransform(1, 0, 0, 1, 0, 0); if (late) { if (turn.visible) { lockScreen(screen, t, spring(t - T.notify, 14, 7)); phone.map.needsUpdate = true } } else if (t < 4.6 || !studio.wet) { studio.wet = t >= 4.6; homeScreen(screen, t, press); const f = ease(3.02, 3.75, t); if (f > 0) { screen.save(); screen.beginPath(); screen.arc(440, 860, 60 + 1250 * f, 0, 7); screen.clip(); const l = screen.createLinearGradient(0, 0, 0, PH); l.addColorStop(0, '#2aa3e3'); l.addColorStop(1, '#045a96'); screen.fillStyle = l; screen.fillRect(0, 0, PW, PH); for (let i = 0; i < 5; i++) { const r = ((t - 3) * 900 + i * 260) % 1300; screen.beginPath(); screen.arc(440, 860, r, 0, 7); screen.lineWidth = 26; screen.strokeStyle = `rgba(255,255,255,${0.32 * (1 - r / 1300)})`; screen.stroke() } screen.restore() } phone.map.needsUpdate = true } drawCards(t, frame); if (late && t > 21.3 && (t < 24.2 || !studio.set)) { studio.set = t >= 24.2; drawLogo(t); logoMap.needsUpdate = true } }
  phone.screen.material.uniforms.sweep.value = late ? mix(-0.5, 1.9, clamp((t - 18.7) / 0.8)) : mix(-0.5, 1.9, clamp((t - 2.0) / 0.8))
  // ocean, rig, whale
  if (phone.stage.visible) {
    const g = t - T.flood; ocean.u.t.value = t; ocean.u.level.value = Math.max(0.004, g > 0 ? L * (1 - Math.exp(-3.6 * g) * Math.cos(5.5 * g)) : 0.004); ocean.u.amp.value = 1 + 1.6 * Math.exp(-2.2 * Math.max(0, g)) * (g > 0 ? 1 : 0); ocean.u.legs.value = t > T.legs ? 0.7 * ease(T.legs, T.legs + 0.15, t) : 0; ocean.u.pipe.value = t > T.derrick + 0.5 ? 1 : 0
    ocean.u.splash.value.set(0, 0, T.flood, 0.03); for (const [x, z, s, a] of [[0, RIGZ, T.legs, 0.05], [0, 0.42, T.whale + 0.12, 0.05], [0, 1.2, T.whale + 1.0, 0.07], [0, 0.62, T.dive - 0.13, 0.09]]) if (t >= s) ocean.u.splash.value.set(x, z, s, a)
    rig.update(t); spray.u.t.value = t; const w = (t - T.whale) / 1.25; whale.mesh.visible = w > 0 && w < 1.25; if (whale.mesh.visible) whale.pose((s) => v2.clone().set(0.04 * Math.sin(s * 3), L - 0.42 + 1.28 * Math.sin(Math.PI * clamp(s, -0.3, 1.3)), 0.2 + 1.12 * s), w * 1.5 - 0.02, 0.46, 1.25, t)
    phone.stage.updateWorldMatrix(true, false); clip.normal.set(0, 1, 0).transformDirection(phone.stage.matrixWorld); clip.constant = -clip.normal.dot(v.set(0, 0.03, 0).applyMatrix4(phone.stage.matrixWorld))
    turn.updateMatrixWorld(true); ocean.u.cam.value.copy(ocean.mesh.worldToLocal(v.copy(cam.position)))
  }
  floor.position.y = BASE - 0.42; floor.visible = !late && tilt > 0.01; floor.material.opacity = 0.34 * tilt ** 4 * (1 + 0.6 * sky.deep.value)
  sun.position.set(2.4 + j[0] * 0.55, 5.6, 2.2 + j[1] * 0.55); sun.target.position.set(0, -0.2, 0); sun.intensity = 2.1
  for (const w of words) w.play(late ? 0 : t, w.a, w.b)
  // cards: out of the rig, round the picture, then into the sea
  const spot = [[-2.25, 0.82, 0.1], [2.28, 0.86, 0], [2.18, -0.38, 0.3], [-2.16, -0.42, 0.3]]
  deck.forEach((c, i) => {
    const t0 = T.cards + i * 0.25, a = spring(t - t0, 9, 5.5), b = inE(9.42 + i * 0.06, 9.9 + i * 0.03, t), vis = t > t0 && b < 1 && !late; c.group.visible = vis; if (!vis) return
    const [x, y, z] = spot[i]; v.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y + 0.05 * Math.sin(t * 1.6 + i * 2)).addScaledVector(fwd, z); v.y += 0.15; v2.set(0, 0.5, 0); c.group.position.lerpVectors(v2, v, a); v2.set(0, -0.35, 0.1); c.group.position.lerp(v2, b); c.group.position.y += 0.9 * Math.sin(Math.PI * b)
    c.group.quaternion.copy(cam.quaternion); c.group.rotateY(-Math.sign(x) * 0.34 + (1 - clamp(a, 0, 1)) * 3.2 * Math.sign(x) + b * 4); c.group.rotateZ(Math.sign(x) * 0.05 + 0.03 * Math.sin(t * 1.3 + i) + b * 2); c.group.scale.setScalar(Math.max(0.001, clamp(a, 0, 1.1) * (1 - 0.85 * b))); c.sweep = mix(-0.5, 2, clamp((t - t0 - 0.25) / 0.7))
  })
  // the button and the tap that starts it all
  const ba = spring(t - T.button, 11, 6), bz = inE(9.4, 9.62, t); button.visible = !late && t > T.button && bz < 1; const tap = bump(t - T.tap - 0.04, 0.08); button.position.set(0, 0.1, 0).addScaledVector(fwd, 2.1).addScaledVector(up, -0.98 - 1.2 * (1 - ba)); button.quaternion.copy(cam.quaternion); button.scale.set((1 - bz) * (1 - 0.08 * tap), (1 - bz) * (1 - 0.14 * tap), 1); button.position.addScaledVector(fwd, -0.12 * tap); button.face.color.copy(C.white).lerp(C.gold, ease(T.tap, T.tap + 0.06, t)); button.body.color.copy(button.face.color)
  const rp = late ? 1 : t < 5 ? (t - T.tapIcon) / 0.55 : (t - T.tap) / 0.55; ripple.visible = rp > 0 && rp < 1; if (ripple.visible) { if (t < 5) { ripple.position.set(0, 0.13, 0.25); ripple.material.color.set(HEX.gold); ripple.scale.setScalar(0.3 + 1.15 * outE(0, 1, rp)) } else { ripple.position.copy(button.position).addScaledVector(fwd, 0.1); ripple.material.color.setRGB(1.2, 1.2, 1.2); ripple.scale.setScalar(0.4 + 1.3 * outE(0, 1, rp)) } ripple.quaternion.copy(cam.quaternion); ripple.material.opacity = 0.9 * (1 - rp) }
  // star
  star.visible = late ? t > 20.72 && t < T.dock + 0.09 : t < 10.05
  if (star.visible) {
    if (late) { // out of the notification, over the word, then down onto the i
      const p = spline(HOME, Math.min(t, 22.86)), u = clamp((t - 20.72) / (T.dock - 20.72)), left = 1 - ease(20.72, 22.95, t); star.position.set(p[0], p[1], p[2])
      if (t > 22.86) star.position.lerp(starHome, clamp((t - 22.86) / 0.14) ** 2); star.scale.setScalar(mix(0.17, 207 * K, ease(20.72, 21.1, t)) * (1 + 0.22 * Math.sin(Math.PI * u))); star.rotation.set(0, left * 9.5, left * 12.6)
    } else {
      const s = spline(STARS, Math.min(t, 8.2)), cs = ease(3.0, 3.6, t); v.set(s[0], s[1], s[2]); v2.set(k[3], k[4], k[5]).addScaledVector(right, s[0]).addScaledVector(up, s[1]).addScaledVector(fwd, s[2]); v.lerp(v2, cs); let size = s[3], spin = 3.2 * t, face = 0
      if (t > 8.2) { v2.copy(button.position).addScaledVector(fwd, 0.28).addScaledVector(right, 0.78); const a = ease(8.45, T.tap, t); v.lerp(v2, a); v.y += 0.42 * Math.sin(Math.PI * a); size = mix(0.36, 0.42, a) }
      if (t > T.tap + 0.08) { const u = clamp((t - T.tap - 0.08) / (T.dive - 0.1 - T.tap - 0.08)); v2.set(0, L, 0.62); phone.stage.localToWorld(v2); v.lerp(v2, u); v.y += 2.6 * Math.sin(Math.PI * Math.min(1, u)) * 0.72 - 1.2 * Math.max(0, t - T.dive + 0.1) * 8; spin += u * 9; size = mix(0.42, 0.34, u) }
      face = Math.max(bump(t - T.tapIcon, 0.28), t > 8.3 ? ease(8.5, 9.0, t) * (1 - ease(9.35, 9.5, t)) : 0); star.position.copy(v); star.scale.setScalar(size * (1 + 0.12 * bump(t - 0.45, 0.1))); star.quaternion.copy(cam.quaternion); star.rotateY((1 - face) * 0.9 * Math.sin(spin * 1.2)); star.rotateZ((1 - outE(0, 0.7, t)) * 9 + (1 - face) * 0.35 * Math.sin(spin) + (t > T.tap + 0.1 ? (t - T.tap - 0.1) * 14 : 0))
    }
  }
  // dust and the lockup
  const d1 = dust1.u; dust1.points.visible = late && t < 18.95; d1.e.value = t - T.strike; d1.g.value = clamp((t - 17.15) / (T.form - 17.15)); d1.alpha.value = 1; const seen = ease(18.42, 18.62, t); phone.glass.visible = !late || seen > 0.99; if (late) { phone.group.traverse((o) => { if (o.material && !o.material.isShadowMaterial) { if (o.material.isShaderMaterial) { if (o.material.uniforms.opacity) o.material.uniforms.opacity.value = seen } else { o.material.transparent = true; o.material.opacity = seen } } }); d1.alpha.value = 1 - ease(18.7, 18.95, t) } dust1.points.rotation.y = 0.35 * (1 - ease(18.6, 19.5, t))
  dust2.points.visible = t > 20.95 && t < 22.05; dust2.u.e.value = Math.max(0, t - 20.95) * 0.9; dust2.u.g.value = clamp((t - 20.95) / 0.95); dust2.u.alpha.value = 1 - ease(21.9, 22.05, t); logo.visible = t > 21.7; logo.material.uniforms.o.value = ease(21.72, 21.95, t); logo.material.uniforms.sweep.value = mix(-0.2, 1.6, clamp((t - 23.35) / 1.1))
}
const drawCards = (t, frame) => { if (t > T.cards - 0.1 && t < 10) for (const c of deck) c.draw(t, frame) }

// ------------------------------------------------------------------ lens: many exposures per frame, added up, then glow and grade
const half = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }
const A = new THREE.WebGLRenderTarget(W, H, half), B = new THREE.WebGLRenderTarget(W, H, half), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }), g1 = [0, 1].map(() => new THREE.WebGLRenderTarget(W >> 2, H >> 2, { ...half, depthBuffer: false })), g2 = [0, 1].map(() => new THREE.WebGLRenderTarget(W >> 4, H >> 4, { ...half, depthBuffer: false }))
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const pass = (fs, u, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: fs, depthTest: false, depthWrite: false, ...o })
const run = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, qc) }
const add = pass('uniform sampler2D a;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(a,u).rgb*k,1.);}', { a: { value: null }, k: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
// the camera sinks through the surface: below the line is the dive, above it the studio
const dip = pass(NOISE + 'uniform sampler2D a,b;uniform float y,t,k;varying vec2 u;void main(){float w=y+.045*sin(u.x*5.+t*9.)+.025*sin(u.x*13.-t*14.)+.05*(fbm(vec3(u.x*5.,t*3.,1.))-.5);float d=u.y-w;vec2 r=u+vec2(.0,.035)*exp(-abs(d)*22.);vec3 c=d>0.?texture2D(a,r).rgb:texture2D(b,r).rgb;float f=fbm(vec3(u*vec2(26.,15.),t*4.));c=mix(c,vec3(.80,.95,1.05),smoothstep(.09,.0,-d)*step(d,0.)*(.35+.65*smoothstep(.40,.62,f)));c+=vec3(.9,1.1,1.2)*smoothstep(.012,.0,abs(d));gl_FragColor=vec4(c*k,1.);}', { a: { value: A.texture }, b: { value: B.texture }, y: { value: 0 }, t: { value: 0 }, k: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
B.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType)
const smear = { a: { value: B.texture }, z: { value: B.depthTexture }, inv: { value: new THREE.Matrix4() }, m0: { value: new THREE.Matrix4() }, m1: { value: new THREE.Matrix4() }, k: { value: 1 } }
const smearAdd = pass('uniform sampler2D a,z;uniform mat4 inv,m0,m1;uniform float k;varying vec2 u;void main(){float d=1.;for(int i=0;i<9;i++)d=min(d,texture2D(z,u+vec2(float(i%3)-1.,float(i/3)-1.)*vec2(.0032,.0057)).r);vec3 c;if(d>=1.)c=texture2D(a,u).rgb;else{vec4 w=inv*vec4(vec3(u,d)*2.-1.,1.);w/=w.w;vec4 p=m0*w,q=m1*w;vec2 e=vec2(0.);if(p.w>.02&&q.w>.02)e=clamp((q.xy/q.w-p.xy/p.w)*.5,vec2(-.12),vec2(.12));c=vec3(0.);for(int i=0;i<9;i++)c+=texture2D(a,u+e*(float(i)/8.-.5)).rgb;c/=9.;}gl_FragColor=vec4(c*k,1.);}', smear, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
const project = (c, m) => m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
const bright = pass('uniform sampler2D a;uniform vec2 d;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=texture2D(a,u+d*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)).rgb;float m=max(s.r,max(s.g,s.b));c+=s*smoothstep(1.02,1.7,m);}gl_FragColor=vec4(min(c*.25,vec3(6.)),1.);}', { a: { value: sum.texture }, d: { value: new THREE.Vector2(1 / W, 1 / H) } })
const blur = pass('uniform sampler2D a;uniform vec2 d;varying vec2 u;void main(){vec3 c=vec3(0.);float n=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/18.);c+=texture2D(a,u+d*float(i)).rgb*w;n+=w;}gl_FragColor=vec4(c/n,1.);}', { a: { value: null }, d: { value: new THREE.Vector2() } })
const grade = pass(`uniform sampler2D a,g,h;uniform float glow,vig,ca,flash,seed;varying vec2 u;
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
  void main(){vec2 c=u-.5;vec2 s=c*dot(c,c)*ca;vec3 x=vec3(texture2D(a,u-s).r,texture2D(a,u).g,texture2D(a,u+s).b);x+=(texture2D(g,u).rgb*.55+texture2D(h,u).rgb*.6)*glow;x*=1.-vig*smoothstep(.25,.85,length(c*vec2(1.15,1.)));
  float m=max(x.r,max(x.g,x.b));if(m>1.){float o=m-1.;x=mix(x/m,vec3(1.),1.-exp(-o*.55));}x=mix(x,vec3(1.),flash);
  x=mix(x*12.92,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x));gl_FragColor=vec4(x+(hs(u)-.5)/255.*step(.0,1.-m*0.),1.);}`, { a: { value: sum.texture }, g: { value: g1[0].texture }, h: { value: g2[0].texture }, glow: { value: 1 }, vig: { value: 0 }, ca: { value: 0 }, flash: { value: 0 }, seed: { value: 0 } })
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }

const shot = (scene, c, to, j) => { c.setViewOffset(W, H, j[0] * 0.5, j[1] * 0.5, W, H); gl.setRenderTarget(to); gl.clear(); gl.render(scene, c) }
const FRAMES = Math.round(T.end * FPS)
window.film = { frames: FRAMES, W, H, FPS }
window.draw = (f, sub = SUB) => {
  const t0 = f / FPS, dive = t0 > 10.36 && t0 < T.strike, hold = t0 > 24.6 || (t0 > 2.2 && t0 < 2.85) || (t0 > 19.8 && t0 < 20.65), n = dive || hold ? sub : Math.round(sub * 1.5), step = SHUTTER / FPS / n; gl.setRenderTarget(sum); gl.setClearColor(0, 0); gl.clear(); gl.setClearColor(0xffffff, 1)
  if (t0 > 10.5 && t0 < 17) drawHud(t0)
  for (let i = 0; i < n; i++) {
    const t = t0 + ((i + 0.5) / n - 0.5) * (SHUTTER / FPS), j = [halton(i + 1, 2) * 2 - 1, halton(i + 1, 3) * 2 - 1], y = (t - 10.02) / 0.3, dry = y < 1.15 || t >= T.strike, wet = y > -0.15 && t < T.strike
    if (dry) { studio(t, f, j); shot(S, cam, A, j) }
    if (wet) { if (!dry) { deep.aim(t - step / 2); project(deep.camera, smear.m0.value); deep.aim(t + step / 2); project(deep.camera, smear.m1.value) } deep.update(t, f); shot(deep.scene, deep.camera, B, j); }
    if (dry && wet) { dip.uniforms.y.value = y; dip.uniforms.t.value = t; dip.uniforms.k.value = 1 / n; run(dip, sum) } else if (wet) { project(deep.camera, smear.inv.value).invert(); smear.k.value = 1 / n; run(smearAdd, sum) } else { add.uniforms.a.value = A.texture; add.uniforms.k.value = 1 / n; run(add, sum) }
  }
  run(bright, g1[0]); const two = (g) => { const [p, r] = g; blur.uniforms.a.value = p.texture; blur.uniforms.d.value.set(1 / p.width, 0); run(blur, r); blur.uniforms.a.value = r.texture; blur.uniforms.d.value.set(0, 1 / p.height); run(blur, p) }
  two(g1); add.uniforms.a.value = g1[0].texture; add.uniforms.k.value = 1; gl.setRenderTarget(g2[0]); gl.setClearColor(0, 1); gl.clear(); run(add, g2[0]); two(g2)
  const dv = ease(10.0, 10.5, t0) * (t0 < T.strike ? 1 : 0), u = grade.uniforms; u.glow.value = dv; u.vig.value = 0.42 * dv; u.ca.value = 0.02 * dv + 0.03 * dv * bump(t0 - T.bed, 0.4); u.flash.value = t0 < T.strike ? ease(T.strike - 0.16, T.strike, t0) : 1 - outE(T.strike, T.strike + 0.24, t0); u.seed.value = f % 97
  run(grade, null); if (dive && hudMesh.visible) gl.render(over, flat)
}
const buf = new Uint8Array(W * H * 4)
/** Draws one frame and posts its raw pixels to the encoder. */
window.push = async (f, url) => { window.draw(f); const c = gl.getContext(); c.bindFramebuffer(c.FRAMEBUFFER, null); c.readPixels(0, 0, W, H, c.RGBA, c.UNSIGNED_BYTE, buf); await fetch(url, { method: 'POST', body: buf }) }
window.ready = true
if (q.has('play')) { const t0 = performance.now(), tick = () => { window.draw(Math.floor(((performance.now() - t0) / 1000) % T.end * FPS), 1); requestAnimationFrame(tick) }; tick() }
