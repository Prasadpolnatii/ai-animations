import grid from "./grid.json";

// Olive trees and cypresses for the hills around the Old City, as extra triangles for the city mesh.
// They stand on open ground only: every building's footprint is marked first and kept clear.
const REACH = 2.4; // km from the middle of the city
const CELL = 0.003;
const SIDE = Math.ceil((2 * REACH) / CELL);

const rand = (() => {
  let s = 1826;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
})();
const hash = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [f, g] = [x - i, y - j].map((k) => k * k * (3 - 2 * k));
  return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g;
};

/** Ground height (km) from the same grid the land is built on. */
export const heightReader = (heights: Int16Array) => {
  const rings: number[] = [0];
  for (const [upto, step] of grid.rings) while (rings[rings.length - 1] < upto) rings.push(rings[rings.length - 1] + Math.max(grid.inner, rings[rings.length - 1] * step));
  const seg = grid.segments;
  return (x: number, z: number) => {
    const r = Math.hypot(x, z);
    let [lo, hi] = [0, rings.length - 1];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (rings[m] <= r) lo = m;
      else hi = m;
    }
    const a = ((((Math.atan2(x, -z) / (2 * Math.PI)) % 1) + 1) % 1) * seg;
    const [i, u, v] = [Math.floor(a), a - Math.floor(a), (r - rings[lo]) / (rings[hi] - rings[lo])];
    const at = (k: number, j: number) => heights[k * seg + (j % seg)] / 1000;
    return (at(lo, i) * (1 - u) + at(lo, i + 1) * u) * (1 - v) + (at(hi, i) * (1 - u) + at(hi, i + 1) * u) * v;
  };
};

type Parts = { pos: Float32Array; look: Float32Array; idx: Uint32Array };
export const plant = (city: Parts, ground: (x: number, z: number) => number, count: number): Parts => {
  const taken = new Uint8Array(SIDE * SIDE);
  const cell = (v: number) => Math.floor((v + REACH) / CELL);
  for (let t = 0; t < city.idx.length; t += 3) {
    const p = [0, 1, 2].map((k) => city.idx[t + k] * 4);
    const xs = p.map((k) => city.pos[k]);
    const zs = p.map((k) => city.pos[k + 1]);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map(cell);
    if (x1 < 0 || z1 < 0 || x0 >= SIDE || z0 >= SIDE || x1 - x0 > 40 || z1 - z0 > 40) continue;
    for (let i = Math.max(0, z0 - 1); i <= Math.min(SIDE - 1, z1 + 1); i++) for (let j = Math.max(0, x0 - 1); j <= Math.min(SIDE - 1, x1 + 1); j++) taken[i * SIDE + j] = 1;
  }
  const [pos, look, idx]: number[][] = [[], [], []];
  const base = city.pos.length / 4;
  for (let made = 0, tries = 0; made < count && tries < count * 12; tries++) {
    const [r, th] = [REACH * Math.sqrt(rand()), rand() * 2 * Math.PI];
    const [x, z] = [r * Math.cos(th), r * Math.sin(th)];
    const grove = 0.6 * noise(x * 6 + 9, z * 6) + 0.4 * noise(x * 21, z * 21 + 5);
    if (grove < 0.46 + 0.22 * rand() || taken[cell(z) * SIDE + cell(x)]) continue;
    made++;
    const tall = rand() < 0.13; // a cypress
    const [h, w] = tall ? [0.008 + 0.005 * rand(), 0.0013] : [0.0032 + 0.003 * rand(), 0.0021 + 0.0016 * rand()];
    const g = ground(x, z);
    const k = base + pos.length / 4;
    const turn = rand() * 6;
    const shade = rand();
    for (const [up, wide] of tall ? [[0.1, 0.8], [0.4, 1]] : [[0.22, 0.75], [0.62, 1]])
      for (let s = 0; s < 6; s++) {
        const a = turn + (s / 6) * 2 * Math.PI;
        const j = wide * w * (0.8 + 0.4 * rand());
        pos.push(x + Math.cos(a) * j, z + Math.sin(a) * j, g, h * up * (0.9 + 0.2 * rand()));
        look.push(shade, 5);
      }
    pos.push(x, z, g, h);
    look.push(shade, 5);
    for (let s = 0; s < 6; s++) {
      const n = (s + 1) % 6;
      idx.push(k + s, k + n, k + 6 + s, k + n, k + 6 + n, k + 6 + s, k + 6 + s, k + 6 + n, k + 12);
    }
  }
  const join = <T extends Float32Array | Uint32Array>(a: T, b: number[]): T => {
    const out = new (a.constructor as new (n: number) => T)(a.length + b.length);
    out.set(a as never);
    out.set(b as never, a.length);
    return out;
  };
  return { pos: join(city.pos, pos), look: join(city.look, look), idx: join(city.idx, idx) };
};
