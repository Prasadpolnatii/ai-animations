import * as THREE from 'three'
import text from '../assets/glyphs.txt'

// Colours measured from the logo file.
export const HEX = { infy: '#0177bd', navy: '#0b2443', gold: '#f0a300', white: '#ffffff' }
export const C = { infy: new THREE.Color(HEX.infy), navy: new THREE.Color(HEX.navy), gold: new THREE.Color(HEX.gold), white: new THREE.Color(1, 1, 1) }

/** Logo outlines as polylines, in the logo's own pixels with y up. */
export const GLYPHS = {}
{
  const n = text.trim().split(/\s+/); let i = 0
  while (i < n.length) {
    const id = n[i++], subs = []
    for (let k = +n[i++]; k > 0; k--) { const p = []; for (let c = +n[i++]; c > 0; c--) p.push([+n[i++], 1196 - +n[i++]]); subs.push(p) }
    GLYPHS[id] = subs
  }
}
export const STAR = { x: 1624.4, y: 295.2 }
export const colourOf = (id) => (id === 'star' ? C.gold : ['I', 'n', 'fy'].includes(id) ? C.infy : C.navy)
export const glyphShape = (id, f = (p) => p) => {
  const [o, ...holes] = GLYPHS[id].map((s) => s.map((p) => new THREE.Vector2(...f(p))))
  const s = new THREE.Shape(o); s.holes = holes.map((h) => new THREE.Path(h)); return s
}
/** The gold star, centred, about 1 unit wide. */
export const starGeometry = (depth = 0.22) => {
  const g = new THREE.ExtrudeGeometry(glyphShape('star', ([x, y]) => [(x - STAR.x) / 207, (y - STAR.y) / 207]), { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 4 })
  g.translate(0, 0, -depth / 2); return g
}
export const roundRect = (w, h, r) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2)
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s
}
