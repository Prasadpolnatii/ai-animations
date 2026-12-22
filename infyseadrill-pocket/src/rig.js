// A toy-sized offshore rig, built from parts that drop into place on the beat.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { C, HEX } from './brand.js'
import { canvas, texture } from './ui.js'
import { T, ease, hash, inE, mix, outE, spring } from './time.js'

const WHITE = new THREE.Color(0.93, 0.96, 1), STEEL = new THREE.Color(0x9fb7cd), GLOW = new THREE.Color(1.0, 0.62, 0.12)
class Part {
  constructor() { this.list = [] }
  add(g, c) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); this.list.push(g); return this }
  box(w, h, d, x, y, z, c, r = 0.008) { const g = Math.min(w, h, d) > 0.03 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return this.add(g, c) }
  cyl(r, h, x, y, z, c, r2 = r, s = 18) { const g = new THREE.CylinderGeometry(r2, r, h, s); g.translate(x, y, z); return this.add(g, c) }
  bar(a, b, r, c, s = 6) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, s); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); return this.add(g, c) }
  mesh(mat) { const m = new THREE.Mesh(mergeGeometries(this.list), mat); m.castShadow = m.receiveShadow = true; return m }
}

const D = 0.66 // deck height above the screen
export class Rig {
  constructor() {
    this.group = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.08, clearcoat: 0.35, clearcoatRoughness: 0.3 }); this.parts = []
    const part = (t0, from, f, drop = 1.6) => { const p = new Part(); f(p); const m = p.mesh(mat); this.group.add(m); this.parts.push({ m, t0, from, drop }); return m }
    const L = [[-0.36, -0.38], [0.36, -0.38], [0.36, 0.38], [-0.36, 0.38]]
    part(T.legs, 'up', (p) => { for (const [x, z] of L) { p.cyl(0.06, D, x, D / 2, z, WHITE); p.cyl(0.064, 0.07, x, 0.5, z, C.gold); p.cyl(0.075, 0.03, x, D - 0.02, z, C.navy) } for (let i = 0; i < 4; i++) { const a = L[i], b = L[(i + 1) % 4]; p.bar([a[0], 0.47, a[1]], [b[0], 0.62, b[1]], 0.013, STEEL); p.bar([b[0], 0.47, b[1]], [a[0], 0.62, a[1]], 0.013, STEEL) } })
    part(T.deck, 'down', (p) => {
      p.box(0.98, 0.045, 1.02, 0, D, 0, C.navy); p.box(1.02, 0.04, 1.06, 0, D + 0.13, 0, C.infy); p.box(0.94, 0.012, 0.98, 0, D + 0.153, 0, new THREE.Color(0x2b93d1))
      for (const [ax, az, bx, bz, n] of [[-0.48, -0.5, 0.48, -0.5, 8], [0.48, -0.5, 0.48, 0.5, 8], [0.48, 0.5, -0.48, 0.5, 8], [-0.48, 0.5, -0.48, -0.5, 8]]) for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, P = (k, y) => [mix(ax, bx, k), y, mix(az, bz, k)]; p.bar(P(a, D + 0.02), P((a + b) / 2, D + 0.115), 0.009, WHITE); p.bar(P((a + b) / 2, D + 0.115), P(b, D + 0.02), 0.009, WHITE) }
    })
    const Y = D + 0.155
    part(T.deck + 0.25, 'down', (p) => { // rails, tanks, containers, lifeboats
      const e = [[-0.49, -0.51, 0.49, -0.51], [0.49, -0.51, 0.49, 0.51], [0.49, 0.51, -0.49, 0.51], [-0.49, 0.51, -0.49, -0.51]]
      for (const [ax, az, bx, bz] of e) { for (const h of [0.035, 0.065]) p.bar([ax, Y + h, az], [bx, Y + h, bz], 0.0035, WHITE, 5); for (let i = 0; i <= 12; i++) p.bar([mix(ax, bx, i / 12), Y, mix(az, bz, i / 12)], [mix(ax, bx, i / 12), Y + 0.065, mix(az, bz, i / 12)], 0.003, WHITE, 5) }
      const col = [C.gold, WHITE, C.navy, new THREE.Color(0x3aa5e0), WHITE, C.gold]; for (let i = 0; i < 6; i++) p.box(0.15, 0.065, 0.065, -0.36 + (i % 2) * 0.012, Y + 0.035 + Math.floor(i / 3) * 0.068, 0.2 + (i % 3) * 0.078, col[i], 0.005)
      for (let i = 0; i < 3; i++) { p.cyl(0.042, 0.17, 0.4, Y + 0.085, -0.02 - i * 0.1, WHITE); p.cyl(0.043, 0.02, 0.4, Y + 0.12, -0.02 - i * 0.1, C.infy) }
      for (let i = 0; i < 3; i++) { const g = new THREE.CapsuleGeometry(0.03, 0.09, 6, 12); g.rotateX(Math.PI / 2); g.translate(-0.545, D + 0.1, -0.28 + i * 0.2); p.add(g, C.gold) }
    })
    // derrick, three sections
    const W = (y) => mix(0.18, 0.048, (y - Y) / 1.12), sec = (y0, y1, n) => (p) => { for (let i = 0; i < n; i++) { const a = mix(y0, y1, i / n), b = mix(y0, y1, (i + 1) / n), u = W(a), v = W(b), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const [x, z] = S[k], [X, Z] = S[(k + 1) % 4]; p.bar([x * u, a, z * u], [x * v, b, z * v], 0.0135, C.navy, 8); p.bar([x * v, b, z * v], [X * v, b, Z * v], 0.008, WHITE); p.bar([x * u, a, z * u], [X * v, b, Z * v], 0.0065, WHITE); p.bar([X * u, a, Z * u], [x * v, b, z * v], 0.0065, WHITE) } } }
    part(T.derrick, 'down', (p) => { p.box(0.46, 0.07, 0.46, 0, Y + 0.035, 0, WHITE); p.box(0.3, 0.04, 0.3, 0, Y + 0.09, 0, C.gold); sec(Y + 0.07, Y + 0.5, 3)(p) })
    part(T.derrick + 0.17, 'down', sec(Y + 0.5, Y + 0.86, 3)); part(T.derrick + 0.33, 'down', (p) => { sec(Y + 0.86, Y + 1.12, 3)(p); p.box(0.17, 0.045, 0.17, 0, Y + 1.14, 0, C.gold); p.bar([0, Y + 1.16, 0], [0, Y + 1.32, 0], 0.005, WHITE) })
    part(T.house, 'down', (p) => { // living quarters with lit windows
      for (let f = 0; f < 3; f++) { p.box(0.5 - f * 0.03, 0.1, 0.19, -0.18, Y + 0.052 + f * 0.105, -0.38, WHITE); for (let i = 0; i < 9; i++) p.box(0.026, 0.034, 0.006, -0.385 + i * 0.05, Y + 0.058 + f * 0.105, -0.283, hash(i + f * 9) > 0.3 ? GLOW : C.navy); for (let i = 0; i < 9; i++) p.box(0.026, 0.034, 0.006, -0.385 + i * 0.05, Y + 0.058 + f * 0.105, -0.477, hash(i + f * 11 + 5) > 0.3 ? GLOW : C.navy); for (let i = 0; i < 3; i++) p.box(0.006, 0.034, 0.026, -0.433 + f * 0.015, Y + 0.058 + f * 0.105, -0.43 + i * 0.05, GLOW) }
      p.box(0.5, 0.012, 0.21, -0.18, Y + 0.32, -0.38, C.infy); for (const [x, z] of [[-0.34, -0.46], [-0.34, -0.3], [-0.06, -0.46], [-0.06, -0.3]]) p.bar([x, Y + 0.32, z], [x, Y + 0.38, z], 0.007, STEEL); p.cyl(0.05, 0.05, 0.02, Y + 0.35, -0.34, WHITE)
    })
    const pad = canvas(256, 256); pad.fillStyle = HEX.navy; pad.fillRect(0, 0, 256, 256); pad.strokeStyle = HEX.gold; pad.lineWidth = 13; pad.beginPath(); pad.arc(128, 128, 92, 0, 7); pad.stroke(); pad.fillStyle = '#fff'; pad.fillRect(88, 78, 20, 100); pad.fillRect(148, 78, 20, 100); pad.fillRect(100, 118, 56, 20)
    const heli = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.02, 8), [new THREE.MeshStandardMaterial({ color: C.infy }), new THREE.MeshStandardMaterial({ map: texture(pad), roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: C.navy })]); heli.geometry.translate(-0.2, Y + 0.39, -0.38); heli.castShadow = true; this.group.add(heli); this.parts.push({ m: heli, t0: T.house + 0.2, from: 'down', drop: 1.6 })
    const ped = part(T.crane, 'down', (p) => { p.cyl(0.035, 0.3, 0.36, Y + 0.15, 0.36, WHITE); p.cyl(0.045, 0.02, 0.36, Y + 0.3, 0.36, C.navy) }); void ped
    this.boom = part(T.crane + 0.12, 'down', (p) => { p.box(0.09, 0.08, 0.1, 0, 0.045, 0, C.gold); p.box(0.05, 0.03, 0.02, 0, 0.06, 0.052, C.navy); const a = [0, 0.05, 0.04], b = [0, 0.4, 0.52]; for (const [x, y] of [[-0.022, 0], [0.022, 0], [0, 0.036]]) p.bar([a[0] + x, a[1] + y, a[2]], [b[0] + x * 0.4, b[1] + y * 0.4, b[2]], 0.006, C.gold); for (let i = 0; i < 9; i++) { const k = i / 9, q = (i + 1) / 9, P = (k, x, y) => [x * (1 - 0.6 * k), mix(a[1], b[1], k) + y * (1 - 0.6 * k), mix(a[2], b[2], k)]; p.bar(P(k, -0.022, 0), P(q, 0, 0.036), 0.0035, C.gold, 4); p.bar(P(k, 0, 0.036), P(q, 0.022, 0), 0.0035, C.gold, 4) } p.bar([0, 0.14, -0.03], b, 0.0025, C.navy, 4); p.bar(b, [0, 0.12, 0.52], 0.0025, C.navy, 4); p.cyl(0.014, 0.03, 0, 0.11, 0.52, C.navy) })
    this.boomAt = this.parts[this.parts.length - 1]
    // moving bits: top drive, pipe, beacon
    this.drive = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.09, 0.075, 2, 0.01), new THREE.MeshPhysicalMaterial({ color: C.gold, roughness: 0.3, clearcoat: 1 })); this.pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 1, 12), new THREE.MeshStandardMaterial({ color: 0xdfeaf4, metalness: 0.7, roughness: 0.25 })); this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.4, 0.3) })); this.beacon.position.y = Y + 1.33; this.group.add(this.drive, this.pipe, this.beacon); this.Y = Y
  }
  update(t) {
    for (const p of this.parts) { const q = t - p.t0; p.m.visible = q > (p.from === 'up' ? 0 : -0.16); const k = p.from === 'up' ? spring(q, 12, 6.5) : q < 0 ? 0 : 1; p.y = p.from === 'up' ? -(D + 0.1) * (1 - k) : q < 0 ? p.drop * (1 - ((q + 0.16) / 0.16) ** 2) : 0; const w = q > 0 && p.from !== 'up' ? Math.exp(-9 * q) * Math.sin(26 * q) : 0; p.m.position.set(0, p.y, 0); p.m.scale.set(1 + 0.1 * w, 1 - 0.16 * w, 1 + 0.1 * w); if (p.from !== 'up') p.m.position.y += 0.16 * w * 0.8 }
    const b = this.boomAt; b.m.position.set(0.36, this.Y + 0.31 + b.y, 0.36); b.m.rotation.y = -2.3 + 0.55 * Math.sin(t * 0.8)
    const on = ease(T.derrick + 0.4, T.derrick + 0.8, t), y = this.Y + mix(0.88, 0.36, 0.5 + 0.5 * Math.sin(t * 2.4)) ; this.drive.visible = this.pipe.visible = on > 0.01; this.drive.scale.setScalar(on || 0.001); this.drive.position.y = y; const y1 = y, y0 = 0.02; this.pipe.scale.set(on || 0.001, y1 - y0, on || 0.001); this.pipe.position.y = (y0 + y1) / 2
    this.beacon.visible = t > T.derrick + 0.5; this.beacon.material.color.setRGB(5, 2.4, 0.3).multiplyScalar(0.35 + 0.65 * (Math.sin(t * Math.PI * 2) > 0 ? 1 : 0.15))
  }
}
