// Beats in seconds (120 bpm: a beat every 0.5 s). scripts/mix.sh repeats them for the sound.
export const T = {
  star: 0.1, w1: 0.35, w2: 0.75, w3: 1.5, w4: 1.85, phone: 1.25, tapIcon: 3.0, flood: 4.0,
  legs: 4.5, deck: 5.0, derrick: 5.5, house: 6.0, crane: 6.5, whale: 6.95, cards: 7.0, button: 8.1, tap: 9.25, plunge: 9.4, dive: 10.0,
  bed: 13.0, strike: 17.0, form: 18.6, notify: 19.5, leave: 20.9, logo: 21.5, dock: 23.0, end: 25.5,
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export const ease = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10) }
export const outE = (a, b, t) => 1 - (1 - clamp((t - a) / (b - a))) ** 3
export const inE = (a, b, t) => clamp((t - a) / (b - a)) ** 3
export const spring = (t, w = 13, d = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(w * t))
export const bump = (t, w = 0.12) => Math.exp(-((t / w) ** 2))
export const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }

/** Smooth path through [time, ...values] keys; velocity never jumps, so the camera never stops dead. */
export const spline = (keys, t) => {
  const n = keys.length
  if (t <= keys[0][0]) return keys[0].slice(1)
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1)
  let i = 0
  while (t > keys[i + 1][0]) i++
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = (t - a[0]) / h
  const slope = (j, c) => {
    if (j === 0 || j === n - 1) return 0
    const l = (keys[j][c] - keys[j - 1][c]) / (keys[j][0] - keys[j - 1][0]), r = (keys[j + 1][c] - keys[j][c]) / (keys[j + 1][0] - keys[j][0])
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
  }
  return a.slice(1).map((_, k) => {
    const c = k + 1, u2 = u * u, u3 = u2 * u
    return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * slope(i, c) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * slope(i + 1, c)
  })
}
