// Lightning strikes: when they happen, how they flicker, and the bolt shapes (seeded, so every
// render is identical). A real strike is several return strokes a few frames apart.

export type Strike = {
  frame: number; // first stroke
  pattern: number[]; // brightness per frame from `frame`
  at: [number, number, number]; // where the bolt meets the sea (world units, m)
  top: number; // cloud base height (m)
  seed: number;
};

export const STRIKES: Strike[] = [
  { frame: 30, pattern: [1, 0.25, 0.95, 0.15, 0.7, 0.35, 0.12, 0, 0, 0.45, 0.1], at: [-45, 0, -430], top: 240, seed: 7 },
  { frame: 98, pattern: [1, 0.8, 0.2, 1, 0.3, 0.85, 0.2, 0.1, 0.55, 0.15, 0.05], at: [52, 0, -300], top: 220, seed: 21 },
  { frame: 168, pattern: [0.9, 0.3, 1, 0.2, 0.6, 0.1, 0, 0.4, 0.1], at: [-80, 0, -380], top: 230, seed: 33 },
  { frame: 222, pattern: [1, 0.5, 0.15, 0.9, 0.25, 0.7, 0.1], at: [30, 0, -460], top: 250, seed: 47 },
];

// Bolt visibility (the channel itself) at a frame
export const boltAt = (s: Strike, frame: number) => {
  const i = frame - s.frame;
  return i >= 0 && i < s.pattern.length ? s.pattern[i] : 0;
};

// Scene flash (sky, sea, ship light): the strokes, plus a short afterglow.
export const flashAt = (frame: number) => {
  let f = 0;
  for (const s of STRIKES) {
    const i = frame - s.frame;
    if (i < 0) continue;
    const stroke = i < s.pattern.length ? s.pattern[i] : 0;
    const after = Math.exp(-Math.max(0, i - s.pattern.length + 1) / 3) * 0.15 * (i < s.pattern.length + 12 ? 1 : 0);
    f = Math.max(f, stroke, after);
  }
  return f;
};

// The strike lighting the scene now (for the flash direction)
export const activeStrike = (frame: number) => {
  let best = STRIKES[0];
  for (const s of STRIKES) if (frame >= s.frame - 1) best = s;
  return best;
};

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// Jagged channel from cloud to sea by midpoint displacement, plus a few forks. Points are 2D
// (x, y) in the bolt's own plane; each list is one polyline.
export const boltPaths = (s: Strike): [number, number][][] => {
  const r = rng(s.seed);
  const jag = (a: [number, number], b: [number, number], spread: number, depth: number): [number, number][] => {
    if (depth === 0) return [a, b];
    const mid: [number, number] = [(a[0] + b[0]) / 2 + (r() - 0.5) * spread, (a[1] + b[1]) / 2 + (r() - 0.5) * spread * 0.3];
    return [...jag(a, mid, spread / 2, depth - 1), ...jag(mid, b, spread / 2, depth - 1).slice(1)];
  };
  const main = jag([0, s.top], [0, 0], 90, 7);
  const forks: [number, number][][] = [];
  for (const k of [0.22, 0.4, 0.58]) {
    const i = Math.floor(main.length * k);
    const start = main[i];
    const dir = r() < 0.5 ? -1 : 1;
    const len = 30 + r() * 50;
    forks.push(jag(start, [start[0] + dir * len, start[1] - len * (0.8 + r() * 0.6)], 30, 4));
  }
  return [main, ...forks];
};
