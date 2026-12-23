import { Vector3 } from "three";
import { FPS } from "./timeline";

type Key = {
  t: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
};

/** Meters. The Empire State Building is 0,0. x = east, y = up, z = south. */
const KEYS: Key[] = [
  { t: 0, pos: [-900, 1480, 1500], look: [40, 0, -140], fov: 42 },
  { t: 1.6, pos: [-760, 930, 1230], look: [70, 60, -210], fov: 41 },
  { t: 3.2, pos: [-560, 575, 905], look: [120, 165, -300], fov: 39 },
  { t: 4, pos: [-470, 500, 770], look: [150, 180, -330], fov: 39 },
];

/** Monotone cubic (Fritsch-Carlson): smooth, and never overshoots a key. */
const track = (ts: number[], vs: number[], t: number) => {
  const n = ts.length;
  if (t <= ts[0]) return vs[0];
  if (t >= ts[n - 1]) return vs[n - 1];
  const d = vs.slice(1).map((v, i) => (v - vs[i]) / (ts[i + 1] - ts[i]));
  const m = vs.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  let k = 0;
  while (t > ts[k + 1]) k++;
  const h = ts[k + 1] - ts[k];
  const s = (t - ts[k]) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    vs[k] * (2 * s3 - 3 * s2 + 1) +
    m[k] * h * (s3 - 2 * s2 + s) +
    vs[k + 1] * (3 * s2 - 2 * s3) +
    m[k + 1] * h * (s3 - s2)
  );
};

const TS = KEYS.map((k) => k.t);
const axis = (get: (k: Key) => number) => {
  const vs = KEYS.map(get);
  return (t: number) => track(TS, vs, t);
};
const px = axis((k) => k.pos[0]);
const py = axis((k) => k.pos[1]);
const pz = axis((k) => k.pos[2]);
const lx = axis((k) => k.look[0]);
const ly = axis((k) => k.look[1]);
const lz = axis((k) => k.look[2]);
const fv = axis((k) => k.fov);

export const cameraAt = (frame: number) => {
  const t = frame / FPS;
  return {
    position: new Vector3(px(t), py(t), pz(t)),
    target: new Vector3(lx(t), ly(t), lz(t)),
    fov: fv(t),
  };
};

/** Km/h, measured from the real camera path. */
export const speedAt = (frame: number) => {
  const a = cameraAt(Math.max(0, frame - 1)).position;
  const b = cameraAt(frame + 1).position;
  return (a.distanceTo(b) / ((frame > 0 ? 2 : 1) / FPS)) * 3.6;
};
