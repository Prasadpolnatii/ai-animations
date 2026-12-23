import { PerspectiveCamera, Vector3 } from "three";
import { NORMAL, RIGHT, TARGET } from "./target";
import { HEIGHT, smooth, WIDTH } from "./timeline";

type V3 = [number, number, number];
type Key = { t: number; pos: V3; look: V3; fov: number };

/** A point on Fifth Avenue, s meters south of 34th Street. */
const fifth = (s: number, y: number, off = 0): V3 => [94 - 0.485 * s + 0.875 * off, y, -2 + 0.875 * s + 0.485 * off];
/** A point in front of the last lit window. */
const window = (out: number, right: number, up: number): V3 =>
  TARGET.clone().addScaledVector(NORMAL, out).addScaledVector(RIGHT, right).add(new Vector3(0, up, 0)).toArray() as V3;

/** Meters. The Empire State Building is 0,0. x = east, y = up, z = south. */
const KEYS: Key[] = [
  // Drop: from above the clouds, over the burning ring, down towards Madison Square
  { t: 0, pos: [-1050, 2700, 2050], look: [0, 0, 20], fov: 40 },
  { t: 1.4, pos: [-900, 1950, 1780], look: [0, 30, 0], fov: 40 },
  { t: 2.5, pos: [-690, 1080, 1420], look: [30, 90, -40], fov: 42 },
  { t: 3.5, pos: [-515, 480, 1120], look: [60, 120, -40], fov: 50 },
  // Street: north up Fifth Avenue against the traffic
  { t: 4.4, pos: fifth(800, 132, 14), look: fifth(150, 95), fov: 60 },
  { t: 5.1, pos: fifth(610, 24, 3), look: fifth(60, 42), fov: 68 },
  { t: 5.8, pos: fifth(470, 5.2), look: fifth(-60, 26), fov: 70 },
  { t: 7.4, pos: fifth(300, 4.4, 1.6), look: fifth(-160, 24), fov: 66 },
  { t: 8.6, pos: fifth(132, 4.8, 1.2), look: fifth(-190, 60), fov: 68 },
  // Climb: straight up the facade
  { t: 9.35, pos: fifth(74, 17), look: [38, 170, -46], fov: 70 },
  { t: 10.05, pos: fifth(84, 250), look: [6, 262, 0], fov: 60 },
  { t: 10.75, pos: [16, 760, 214], look: [0, 150, 8], fov: 50 },
  // Scan: hold high above the city
  { t: 11.6, pos: [-60, 1090, 470], look: [0, 40, -30], fov: 47 },
  { t: 14.9, pos: [-150, 1010, 560], look: [0, 60, -40], fov: 45 },
  // Blackout: fall towards the one window that stays on
  { t: 16.4, pos: [-170, 760, 520], look: [-2, 150, 0], fov: 42 },
  { t: 17.5, pos: window(215, 34, 118), look: window(0, 0, -6), fov: 38 },
  { t: 18.35, pos: window(34, 6, 9), look: window(0, 0, 0.4), fov: 34 },
  { t: 19.0, pos: window(8.6, 1.1, 0.5), look: window(-1.5, 0.05, -0.06), fov: 32 },
  { t: 20.1, pos: window(5.7, 0.42, 0.1), look: window(-1.5, 0.02, -0.16), fov: 30.5 },
];

/** Monotone cubic (Fritsch-Carlson): smooth, and never overshoots a key. */
const track = (ts: number[], vs: number[]) => {
  const n = ts.length;
  const d = vs.slice(1).map((v, i) => (v - vs[i]) / (ts[i + 1] - ts[i]));
  const m = vs.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2] * 0.4;
    if (d[i - 1] * d[i] <= 0) return 0;
    const w1 = 2 * (ts[i + 1] - ts[i]) + ts[i] - ts[i - 1];
    const w2 = ts[i + 1] - ts[i] + 2 * (ts[i] - ts[i - 1]);
    return (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  });
  return (t: number) => {
    if (t <= ts[0]) return vs[0];
    if (t >= ts[n - 1]) return vs[n - 1];
    let k = 0;
    while (t > ts[k + 1]) k++;
    const h = ts[k + 1] - ts[k];
    const s = (t - ts[k]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return vs[k] * (2 * s3 - 3 * s2 + 1) + m[k] * h * (s3 - 2 * s2 + s) + vs[k + 1] * (3 * s2 - 2 * s3) + m[k + 1] * h * (s3 - s2);
  };
};
const TS = KEYS.map((k) => k.t);
const axis = (get: (k: Key) => number) => track(TS, KEYS.map(get));
const pos = [0, 1, 2].map((i) => axis((k) => k.pos[i]));
const look = [0, 1, 2].map((i) => axis((k) => k.look[i]));
const fov = axis((k) => k.fov);

const rawPosition = (t: number) => new Vector3(pos[0](t), pos[1](t), pos[2](t));
const rawTarget = (t: number) => new Vector3(look[0](t), look[1](t), look[2](t));
const heading = (t: number) => {
  const d = rawTarget(t).sub(rawPosition(t));
  return Math.atan2(d.x, -d.z);
};

/** Meters per second along the real path. */
export const speedAt = (t: number) => rawPosition(Math.max(0, t - 0.02)).distanceTo(rawPosition(t + 0.02)) / (t < 0.02 ? t + 0.02 : 0.04);

export const cameraAt = (t: number) => {
  const position = rawPosition(t);
  const target = rawTarget(t);
  const speed = speedAt(t);
  // Bank into turns, but only while flying forwards and not when looking straight down
  let turn = heading(t + 0.08) - heading(t - 0.08);
  if (turn > Math.PI) turn -= 2 * Math.PI;
  if (turn < -Math.PI) turn += 2 * Math.PI;
  const flat = Math.abs(target.y - position.y) / position.distanceTo(target);
  const roll = Math.max(-0.2, Math.min(0.2, turn * 0.55)) * (1 - smooth(0.45, 0.8, flat));
  // Small handheld shake that grows with speed and calms down at the window
  const amp = (0.0007 + 0.0028 * smooth(20, 160, speed)) * (1 - 0.6 * smooth(18.3, 19, t));
  const shake = (f: number, p: number) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.13 + p * 1.7) * 0.4;
  return { position, target, fov: fov(t), roll: roll + amp * shake(9, 1), pitch: amp * shake(13, 4), yaw: amp * shake(11, 2), speed };
};

/** Applies the path to a real camera. Used by the renderer and by the overlay. */
export const aimCamera = (camera: PerspectiveCamera, t: number, aspect = WIDTH / HEIGHT) => {
  const c = cameraAt(t);
  camera.position.copy(c.position);
  camera.up.set(0, 1, 0);
  camera.lookAt(c.target);
  camera.rotateY(c.yaw);
  camera.rotateX(c.pitch);
  camera.rotateZ(-c.roll);
  camera.fov = c.fov;
  camera.aspect = aspect;
  // Keeps depth precise both on the pavement and above the clouds
  camera.near = Math.min(12, Math.max(0.25, c.position.y * 0.012));
  if (t > 17.2) camera.near = 0.5;
  // Haze hides everything this far away at street level
  camera.far = c.position.y < 40 ? 4500 : 40000;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return c;
};
