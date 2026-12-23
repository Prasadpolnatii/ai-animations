import type { Cam } from "../stage/geo";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 to 1 between two times, eased at both ends. */
export const ramp = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const easeIn = (t: number, a: number, b: number, p = 2) => clamp((t - a) / (b - a)) ** p;
export const easeOut = (t: number, a: number, b: number, p = 3) => 1 - (1 - clamp((t - a) / (b - a))) ** p;
/** Fades in at a, holds, fades out by b. */
export const during = (t: number, a: number, b: number, fade = 0.3, out = fade) => ramp(t, a, a + fade) * (1 - ramp(t, b - out, b));

type Key = [number, Partial<Cam>];
const BASE: Cam = { lat: 0, lon: 0, h: 0, dist: 1000, az: 0, el: 45, roll: 0, fov: 40, panX: 0, panY: 0 };

/** Smooth curve through (time, value) points that never overshoots them (monotone cubic). */
export const curve = (t: number, ks: [number, number][]) => {
  const n = ks.length;
  if (t <= ks[0][0]) return ks[0][1];
  if (t >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 0;
  while (t > ks[i + 1][0]) i++;
  const slope = (j: number) => (ks[j + 1][1] - ks[j][1]) / (ks[j + 1][0] - ks[j][0]);
  const tangent = (j: number) => {
    if (j === 0 || j === n - 1) return 0;
    const [a, b] = [slope(j - 1), slope(j)];
    if (a * b <= 0) return 0;
    const [ha, hb] = [ks[j][0] - ks[j - 1][0], ks[j + 1][0] - ks[j][0]];
    return (3 * (ha + hb)) / ((2 * hb + ha) / a + (hb + 2 * ha) / b);
  };
  const h = ks[i + 1][0] - ks[i][0];
  const x = (t - ks[i][0]) / h;
  const [x2, x3] = [x * x, x * x * x];
  return (2 * x3 - 3 * x2 + 1) * ks[i][1] + (x3 - 2 * x2 + x) * h * tangent(i) + (-2 * x3 + 3 * x2) * ks[i + 1][1] + (x3 - x2) * h * tangent(i + 1);
};

/** A camera move: each setting runs through its own keys, distance on a log scale so zooms feel even. */
export const track = (t: number, keys: Key[]): Cam => {
  const out = { ...BASE };
  for (const k of Object.keys(BASE) as (keyof Cam)[]) {
    const ks = keys.filter(([, c]) => c[k] !== undefined).map(([at, c]) => [at, k === "dist" ? Math.log(c[k]!) : c[k]!] as [number, number]);
    if (!ks.length) continue;
    const v = curve(t, ks);
    out[k] = k === "dist" ? Math.exp(v) : v;
  }
  return out;
};

const wob = (t: number, s: number) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.1 + s * 2.3) * 0.3 + Math.sin(t * 5.3 + s * 4.1) * 0.2;
/** A breath of hand-held movement, plus a jolt that dies away after each hit. */
export const alive = (c: Cam, t: number, amount: number, hits: [number, number][] = []): Cam => {
  let jolt = 0;
  for (const [at, power] of hits) if (t >= at) jolt += power * Math.exp(-(t - at) * 7);
  const k = c.fov / 40;
  return {
    ...c,
    roll: c.roll + wob(t, 1) * 0.35 * amount + Math.sin(t * 71) * jolt * 1.2,
    panX: c.panX + (wob(t, 5) * 0.006 * amount + Math.sin(t * 83) * jolt * 0.02) * k,
    panY: c.panY + (wob(t, 9) * 0.005 * amount + Math.cos(t * 67) * jolt * 0.026) * k,
  };
};
