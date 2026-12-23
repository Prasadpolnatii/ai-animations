import { cross, norm, add, type V3 } from "./geo";
import { mesh, type GL, type Mesh } from "./gl";

/** A three-masted wooden ship, about one unit long: x right, y up, z forward. */
export const buildShip = (gl: GL): Mesh => {
  const [pos, nor, col]: number[][] = [[], [], []];
  const tri = (a: V3, b: V3, c: V3, k: V3) => {
    const n = norm(cross(add(b, a, -1), add(c, a, -1)));
    for (const p of [a, b, c]) {
      pos.push(...p);
      nor.push(...n);
      col.push(...k);
    }
  };
  const quad = (a: V3, b: V3, c: V3, d: V3, k: V3) => (tri(a, b, c, k), tri(a, c, d, k));
  const [wood, dark, deck, sail, sail2]: V3[] = [[0.30, 0.13, 0.06], [0.10, 0.045, 0.03], [0.46, 0.27, 0.14], [0.95, 0.86, 0.70], [0.86, 0.74, 0.56]];
  // hull: cross-sections from stern to bow
  const n = 18;
  const m = 9;
  const ring = (i: number): V3[] => {
    const t = i / n;
    const z = -0.46 + 0.92 * t;
    const beam = 0.125 * Math.min(1, (0.62 + t * 1.6) * Math.pow(Math.max(0.0004, 1 - t), 0.42) * 1.25);
    const rail = 0.115 + 0.05 * (t - 0.5) ** 2 * 4 * (t < 0.5 ? 1.25 : 0.9);
    const keel = -0.06 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)) - 0.015;
    return Array.from({ length: m }, (_, j) => {
      const a = (j / (m - 1)) * 2 - 1;
      const depth = Math.pow(Math.abs(a), 2.6);
      return [Math.sign(a) * beam * Math.pow(Math.abs(a), 0.55), keel + (rail - keel) * depth, z] as V3;
    });
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring(i), ring(i + 1)];
    for (let j = 0; j < m - 1; j++) quad(a[j], b[j], b[j + 1], a[j + 1], j === 0 || j === m - 2 ? (i % 3 ? wood : dark) : j === 1 || j === m - 3 ? [0.62, 0.42, 0.18] : wood);
    const y = (r: V3[]) => r[0][1] - 0.022;
    quad([a[0][0], y(a), a[0][2]], [a[m - 1][0], y(a), a[0][2]], [b[m - 1][0], y(b), b[0][2]], [b[0][0], y(b), b[0][2]], deck);
  }
  const s = ring(0);
  for (let j = 1; j < m - 1; j++) tri(s[0], s[j], s[j + 1], [0.5, 0.3, 0.12]);
  const pole = (a: V3, b: V3, r: number, k: V3) => {
    const d = norm(add(b, a, -1));
    const u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const w = cross(d, u);
    for (let i = 0; i < 6; i++) {
      const at = (o: V3, x: number): V3 => add(add(o, u, r * Math.cos(x)), w, r * Math.sin(x));
      const [x, y] = [(i / 6) * 2 * Math.PI, ((i + 1) / 6) * 2 * Math.PI];
      quad(at(a, x), at(b, x), at(b, y), at(a, y), k);
    }
  };
  const canvas = (z: number, y0: number, y1: number, w0: number, w1: number, belly: number) => {
    const [a, b] = [8, 5];
    const at = (i: number, j: number): V3 => {
      const [u, v] = [(i / a) * 2 - 1, j / b];
      const w = w0 + (w1 - w0) * v;
      return [u * w, y0 + (y1 - y0) * v + 0.012 * (1 - v) * (u * u), z + belly * Math.sin(Math.PI * (0.12 + 0.76 * v)) * (1 - 0.75 * u * u)];
    };
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), (i + j) % 2 ? sail : sail2.map((c, k) => (c + sail[k] * 2) / 3) as V3);
    pole([-w1 * 1.08, y1, z], [w1 * 1.08, y1, z], 0.005, dark);
  };
  for (const [z, h, w] of [[0.26, 0.62, 0.165], [0.0, 0.70, 0.185], [-0.28, 0.56, 0.135]]) {
    pole([0, 0.05, z], [0, 0.1 + h, z], 0.0085, dark);
    canvas(z + 0.012, 0.17, 0.17 + h * 0.36, w, w * 0.92, 0.055);
    canvas(z + 0.012, 0.185 + h * 0.36, 0.17 + h * 0.66, w * 0.88, w * 0.72, 0.045);
    canvas(z + 0.012, 0.185 + h * 0.66, 0.17 + h * 0.84, w * 0.68, w * 0.5, 0.03);
  }
  pole([0, 0.13, 0.42], [0, 0.23, 0.68], 0.008, dark);
  tri([0, 0.20, 0.62], [0, 0.17, 0.33], [0, 0.56, 0.27], sail);
  tri([0, 0.16, 0.50], [0, 0.16, 0.36], [0, 0.40, 0.27], sail2);
  return mesh(gl, [{ size: 3, data: new Float32Array(pos) }, { size: 3, data: new Float32Array(nor) }, { size: 3, data: new Float32Array(col) }]);
};
