// Everything drawn flat: phone screens, data cards and words, painted on 2D canvases.
import * as THREE from 'three'
import { GLYPHS, HEX } from './brand.js'
import { clamp, hash, outE, mix, ease } from './time.js'

const SG = '"Space Grotesk"', IN = 'Inter', MONO = '"JetBrains Mono"'
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.textBaseline = 'alphabetic'; return g }
export const texture = (g) => { const t = new THREE.CanvasTexture(g.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t }
const font = (g, w, s, f = IN, sp = 0) => { g.font = `${w} ${s}px ${f}`; g.letterSpacing = `${sp}px` }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const put = (g, s, x, y, c, a = 'left') => { g.fillStyle = c; g.textAlign = a; g.fillText(s, x, y) }
export const starPath = (g, x, y, r, rot = 0) => { g.beginPath(); for (const [i, p] of GLYPHS.star[0].entries()) { const a = (p[0] - 1624.4) / 110 * r, b = -(p[1] - 295.2) / 110 * r, X = x + a * Math.cos(rot) - b * Math.sin(rot), Y = y + a * Math.sin(rot) + b * Math.cos(rot); i ? g.lineTo(X, Y) : g.moveTo(X, Y) } g.closePath() }
/** The full logo in 2D; `mono` paints every letter one colour. */
export const logo2d = (g, x, y, w, mono) => { const k = w / 1641; for (const id in GLYPHS) { g.beginPath(); for (const s of GLYPHS[id]) { s.forEach((p, i) => { const X = x + (p[0] - 203) * k, Y = y - p[1] * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y) }); g.closePath() } g.fillStyle = id === 'star' ? HEX.gold : mono || (['I', 'n', 'fy'].includes(id) ? HEX.infy : HEX.navy); g.fill('evenodd') } }

// ---------------------------------------------------------------- phone, 880 x 1886
export const PW = 880, PH = 1886
const statusBar = (g, c = '#fff') => {
  font(g, 600, 40); put(g, '9:41', 92, 92, c); g.fillStyle = c
  for (let i = 0; i < 4; i++) { rr(g, 672 + i * 13, 88 - 9 - i * 7, 9, 9 + i * 7, 2); g.fill() }
  rr(g, 742, 62, 58, 28, 9); g.globalAlpha = 0.4; g.lineWidth = 3; g.strokeStyle = c; g.stroke(); g.globalAlpha = 1; rr(g, 747, 67, 42, 18, 5); g.fill()
  g.fillStyle = '#000'; rr(g, 440 - 128, 42, 256, 72, 36); g.fill()
}
const seaWall = (g, t, top = '#0d3a66') => {
  const l = g.createLinearGradient(0, 0, 0, PH); l.addColorStop(0, top); l.addColorStop(0.45, '#0a5f9e'); l.addColorStop(1, '#071a33'); g.fillStyle = l; g.fillRect(0, 0, PW, PH)
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, PH); for (let x = 0; x <= PW; x += 22) g.lineTo(x, 980 + k * 190 + 34 * Math.sin(x / (130 + k * 30) + t * (1.4 - k * 0.2) + k * 2)); g.lineTo(PW, PH); g.closePath(); g.fillStyle = ['rgba(1,119,189,.55)', 'rgba(6,84,142,.6)', 'rgba(8,56,102,.7)', 'rgba(9,32,62,.85)'][k]; g.fill() }
}
/** Home screen: one big app tile that the star taps. */
export const homeScreen = (g, t, press) => {
  seaWall(g, t); statusBar(g)
  font(g, 500, 38, SG); put(g, 'Good morning', 72, 236, 'rgba(255,255,255,.7)'); font(g, 700, 84, SG, -2); put(g, 'Your ocean', 70, 326, '#fff'); put(g, 'is ready.', 70, 414, '#fff')
  const s = 1 - 0.09 * press, w = 640 * s, h = 640 * s, x = 440 - w / 2, y = 860 - h / 2
  g.shadowColor = 'rgba(0,10,30,.55)'; g.shadowBlur = 80; g.shadowOffsetY = 40; rr(g, x, y, w, h, 150 * s); g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetY = 0
  g.save(); rr(g, x, y, w, h, 150 * s); g.clip()
  const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#e4f1fb'); g.fillStyle = l; g.fillRect(x, y, w, h)
  for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y + h); for (let i = 0; i <= 32; i++) g.lineTo(x + (w * i) / 32, y + h * (0.62 + k * 0.1) + 17 * Math.sin(i / 3.4 + t * 2.4 + k * 1.7)); g.lineTo(x + w, y + h); g.fillStyle = ['#59b1e3', HEX.infy, HEX.navy][k]; g.fill() }
  starPath(g, 440, y + h * 0.35, 128 * s, 0.1 * Math.sin(t * 2)); g.fillStyle = HEX.gold; g.fill(); g.restore()
  font(g, 700, 46, SG); put(g, 'InfySeadrill', 440, 1262, '#fff', 'center'); font(g, 500, 32); put(g, 'Tap to dive in', 440, 1316, 'rgba(255,255,255,.65)', 'center')
  for (let i = 0; i < 4; i++) { rr(g, 92 + i * 180, 1640, 150, 150, 38); g.fillStyle = 'rgba(255,255,255,.13)'; g.fill() }
  if (press > 0) { g.fillStyle = `rgba(255,255,255,${0.5 * press})`; g.fillRect(0, 0, PW, PH) }
}
/** Lock screen with the notification that closes the story. */
export const lockScreen = (g, t, n) => {
  seaWall(g, t, '#2b8fcf'); statusBar(g)
  font(g, 600, 42, SG); put(g, 'Tuesday, 22 December', 440, 286, 'rgba(255,255,255,.85)', 'center'); font(g, 700, 230, SG, -8); put(g, '9:41', 432, 500, '#fff', 'center')
  if (n > 0.01) {
    const s = mix(0.8, 1, n), y = 1010 + 70 * (1 - n); g.save(); g.globalAlpha = clamp(n * 1.6); g.translate(440, y); g.scale(s, s)
    g.shadowColor = 'rgba(0,16,40,.45)'; g.shadowBlur = 70; g.shadowOffsetY = 26; rr(g, -396, -118, 792, 236, 62); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetY = 0
    rr(g, -360, -72, 144, 144, 36); g.fillStyle = HEX.navy; g.fill(); starPath(g, -288, 2, 54); g.fillStyle = HEX.gold; g.fill()
    font(g, 600, 32); put(g, 'InfySeadrill', -184, -38, '#5a6b80'); put(g, 'now', 356, -38, '#8b99aa', 'right'); font(g, 700, 47, SG, -0.6); put(g, 'Target depth reached.', -184, 22, HEX.navy); font(g, 500, 32); put(g, '3,500 m. We found gold.', -184, 72, '#41546b')
    g.restore()
  }
  g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, 300, 1838, 280, 10, 5); g.fill()
}

// ---------------------------------------------------------------- cards, 960 x 600
export const CW = 960, CH = 600
const head = (g, s, c, dot) => { font(g, 600, 30, IN, 1); put(g, s, 98, 88, c); g.beginPath(); g.arc(66, 78, 11, 0, 7); g.fillStyle = dot; g.fill() }
const back = (g, a, b) => { const l = g.createLinearGradient(0, 0, CW, CH); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, CW, CH) }
export const cards = {
  code(g, t) {
    back(g, '#0d2c52', '#081a32'); head(g, 'rig.jsx', 'rgba(255,255,255,.7)', HEX.gold); font(g, 600, 47, MONO, -1)
    const L = [[['<Rig', '#5cc0f5']], [['  depth', '#fff'], ['={', '#7f97b5'], ['3500', HEX.gold], ['}', '#7f97b5']], [['  sea', '#fff'], ['={', '#7f97b5'], ['live', HEX.gold], ['}', '#7f97b5']], [['  onStrike', '#fff'], ['={', '#7f97b5'], ['gold', HEX.gold], ['}', '#7f97b5']], [['/>', '#5cc0f5']]]
    let n = Math.floor(t * 34); L.forEach((l, i) => { let x = 66; for (const [s, c] of l) { const v = s.slice(0, Math.max(0, n)); n -= s.length; g.fillStyle = c; g.textAlign = 'left'; g.fillText(v, x, 196 + i * 76); x += g.measureText(s).width } })
  },
  sea(g, t) {
    back(g, '#ffffff', '#e8f3fb'); head(g, 'Sea state', '#5a6b80', HEX.infy); font(g, 700, 170, SG, -7); put(g, (2.4 + 0.2 * Math.sin(t * 1.3)).toFixed(1), 58, 268, HEX.navy); font(g, 700, 60, SG); put(g, 'm waves', 336, 268, HEX.infy)
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, CH); for (let x = 0; x <= CW; x += 12) g.lineTo(x, 400 + k * 52 + (44 - k * 8) * Math.sin(x / (92 - k * 10) + t * (3 + k * 0.5) + k) + 13 * Math.sin(x / 31 - t * 4)); g.lineTo(CW, CH); g.fillStyle = ['#8fd0f2', HEX.infy, HEX.navy][k]; g.fill() }
  },
  twin(g, t) {
    back(g, '#0a86d2', '#015f99'); head(g, 'Live twin', 'rgba(255,255,255,.85)', '#fff'); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.lineJoin = 'round'
    const a = t * 0.9, P = (x, y, z) => { const X = x * Math.cos(a) - z * Math.sin(a), Z = x * Math.sin(a) + z * Math.cos(a), k = 640 / (4.2 + Z); return [650 + X * k, 390 - (y - 0.55) * k + Z * 18] }, ln = (...p) => { g.beginPath(); p.forEach((q, i) => { const [x, y] = P(...q); i ? g.lineTo(x, y) : g.moveTo(x, y) }); g.stroke() }
    const box = (w, d, y0, y1) => { for (const y of [y0, y1]) ln([-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d], [-w, y, -d]); for (const [x, z] of [[-w, -d], [w, -d], [w, d], [-w, d]]) ln([x, y0, z], [x, y1, z]) }
    box(0.62, 0.62, 0.3, 0.42); for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) ln([x, -0.45, z], [x, 0.3, z])
    for (let i = 0; i < 5; i++) { const w = 0.25 - i * 0.045, v = w - 0.045, y = 0.42 + i * 0.24; box(w, w, y, y); ln([-w, y, w], [v, y + 0.24, v]); ln([w, y, w], [-v, y + 0.24, v]); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ln([sx * w, y, sz * w], [sx * v, y + 0.24, sz * v]) }
    font(g, 700, 96, SG, -3); put(g, 'Every', 62, 320, '#fff'); put(g, 'bolt.', 62, 416, '#fff'); font(g, 500, 32); put(g, 'Rotating at 60 fps', 66, 506, 'rgba(255,255,255,.75)')
  },
  rpm(g, t) {
    back(g, HEX.gold, '#ffbe2e'); head(g, 'Drill speed', 'rgba(11,36,67,.75)', HEX.navy); const v = 142 + Math.round(5 * Math.sin(t * 5)); font(g, 700, 250, SG, -12); put(g, String(v), 52, 372, HEX.navy); font(g, 700, 60, SG); put(g, 'rpm', 66, 470, HEX.navy)
    g.lineCap = 'round'; g.lineWidth = 34; g.strokeStyle = 'rgba(11,36,67,.18)'; g.beginPath(); g.arc(730, 340, 150, 2.4, 7.02); g.stroke(); g.strokeStyle = HEX.navy; g.beginPath(); g.arc(730, 340, 150, 2.4, 2.4 + 3.3 + 0.35 * Math.sin(t * 5)); g.stroke(); starPath(g, 730, 344, 66, t * 6); g.fillStyle = HEX.navy; g.fill(); g.lineCap = 'butt'
  },
  rock(g, t) {
    back(g, '#0b2443', '#123a68'); head(g, 'Formation scan', 'rgba(255,255,255,.75)', '#5cc0f5')
    for (let i = 0; i < 38; i++) { const h = 40 + 250 * Math.abs(Math.sin(i * 0.42 + t * 2.2) * 0.6 + 0.4 * Math.sin(i * 1.1 - t * 3)); rr(g, 62 + i * 22.4, 520 - h, 13, h, 6); g.fillStyle = i > 26 && i < 33 ? HEX.gold : '#2c9adb'; g.fill() }
    font(g, 700, 74, SG, -2); put(g, 'Gold ahead', 60, 196, '#fff')
  },
  deep(g, t) {
    back(g, '#ffffff', '#dff0fb'); head(g, 'Depth', '#5a6b80', HEX.gold); font(g, 700, 218, SG, -11); put(g, '3,000', 46, 360, HEX.navy); font(g, 700, 70, SG, -1); put(g, 'metres and falling', 62, 470, HEX.infy)
  },
}

// ---------------------------------------------------------------- words
/** Paints one line of type and returns its texture and its aspect ratio. */
export const word = (s, colour = HEX.navy, weight = 700, face = SG, spacing = -0.045) => {
  const S = 200, g = canvas(8, 8); font(g, weight, S, face, S * spacing); const w = Math.ceil(g.measureText(s).width + S * 0.24); g.canvas.width = w; g.canvas.height = Math.ceil(S * 1.36); font(g, weight, S, face, S * spacing); put(g, s, S * 0.12, S * 0.99, colour); return { map: texture(g), aspect: w / g.canvas.height }
}
