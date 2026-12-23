import { useCallback, useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial } from "three";
import { useThree } from "@react-three/fiber";
import { random } from "remotion";
import { useSceneTime } from "./clock";
import { COMMON } from "./glsl";
import { U } from "./uniforms";
import type { City, Road } from "./useCity";

type Car = { road: number; dir: 1 | -1; offset: number; start: number; speed: number; paint: [number, number, number, number] };

const lightVertex = /* glsl */ `
${COMMON}
attribute vec3 aDir; // heading x, heading z, 1 = headlight / 0 = tail light
varying vec3 vC; varying float vVeil;
void main(){
  vec4 mv = viewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 1.);
  vec3 toCam = normalize(cameraPosition - position);
  float facing = dot(vec3(aDir.x, 0., aDir.y), toCam) * (aDir.z > .5 ? 1. : -1.);
  float vis = .26 + 1.1 * smoothstep(-.05, .85, facing);
  float focal = projectionMatrix[1][1] * uResolution.y * .5;
  float want = (aDir.z > .5 ? 1.9 : 1.3) * focal / dist;
  float floorPx = 2.4 * uResolution.y / 1080.;
  float size = clamp(want, floorPx, .11 * uResolution.y);
  gl_PointSize = size;
  float dim = clamp(want / size, .32, 1.) * (want > size * 1.01 ? .8 : 1.);
  float rad = length(position.xz);
  float here = grid(position.xz, 0.) * smoothstep(300., 700., uReveal - rad) * smoothstep(2900., 1700., rad);
  vC = (aDir.z > .5 ? vec3(1., .82, .60) * 1.25 * smoothstep(4., 30., dist) : vec3(1., .065, .025) * 2.3) * vis * dim * here;
  vVeil = exp(-dist * .00035);
}`;
const lightFragment = /* glsl */ `
precision highp float;
varying vec3 vC; varying float vVeil;
void main(){
  float r = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(vC * vVeil * exp(-r * r * 5.) * (1. - smoothstep(.75, 1., r)), 1.);
}`;

const bodyVertex = /* glsl */ `
attribute float aPart; attribute vec4 aCar; attribute vec4 aPaint;
varying vec3 vW; varying vec3 vN; varying float vPart; varying vec4 vPaint; varying vec3 vL;
void main(){
  vec2 f = aCar.zw;
  vec3 p = position; if (aPart > 4.5 && aPaint.w < .5) p *= 0.;
  vW = vec3(aCar.x + f.x * p.x - f.y * p.z, p.y, aCar.y + f.y * p.x + f.x * p.z);
  vN = vec3(f.x * normal.x - f.y * normal.z, normal.y, f.y * normal.x + f.x * normal.z);
  vPart = aPart; vPaint = aPaint; vL = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
}`;
const bodyFragment = /* glsl */ `
${COMMON}
varying vec3 vW; varying vec3 vN; varying float vPart; varying vec4 vPaint; varying vec3 vL;
void main(){
  if (uReveal - length(vW.xz) < 520.) discard;
  float on = grid(vW.xz, 0.);
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), R = reflect(-V, N);
  float fr = .06 + .94 * pow(1. - max(dot(N, V), 0.), 4.);
  // Rows of lamps and shop windows sliding over wet paint
  float streaks = pow(max(0., sin(vW.x * .47 + vW.z * .43 + R.y * 5.)), 6.) * smoothstep(-.1, .5, R.y);
  vec3 env = skyColor(vec3(R.x, abs(R.y), R.z)) * 1.6 + on * vec3(1., .55, .27) * (.9 * streaks + .28 * smoothstep(.5, -.1, abs(R.y)));
  vec3 light = on * vec3(1., .55, .28) * (.20 + .22 * max(N.y, 0.)) + vec3(.020, .026, .040);
  vec3 col;
  if (vPart < .5) col = vPaint.rgb * light + env * fr * .75;
  else if (vPart < 1.5) col = vec3(.006) + env * (fr + .06);
  else if (vPart < 2.5) col = vec3(.012);
  else if (vPart < 3.5) col = vec3(1., .87, .70) * 2.6 * on;
  else if (vPart < 4.5) col = vec3(1., .06, .025) * 3.2 * on;
  else col = vec3(1., .80, .45) * 2.4 * on;
  gl_FragColor = vec4(haze(col, vW, cameraPosition), 1.);
}`;

/** A simple sedan, nose towards +x. Parts: 0 paint, 1 glass, 2 tyre, 3 headlight, 4 tail light, 5 roof light. */
const carGeometry = () => {
  const pos: number[] = [];
  const nor: number[] = [];
  const part: number[] = [];
  type P = [number, number, number];
  const tri = (a: P, b: P, c: P, id: number) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    for (const p of [a, b, c]) {
      pos.push(...p);
      nor.push(n[0] / l, n[1] / l, n[2] / l);
      part.push(id);
    }
  };
  // Side profile with its own half width at every point, swept across the car
  const shell = (prof: [number, number, number][], ids: number[], side: number) => {
    const n = prof.length;
    for (let i = 0; i < n; i++) {
      const [x0, y0, w0] = prof[i];
      const [x1, y1, w1] = prof[(i + 1) % n];
      const id = ids[i] ?? 0;
      tri([x0, y0, w0], [x0, y0, -w0], [x1, y1, -w1], id);
      tri([x0, y0, w0], [x1, y1, -w1], [x1, y1, w1], id);
    }
    const cx = prof.reduce((s, p) => s + p[0], 0) / n;
    const cy = prof.reduce((s, p) => s + p[1], 0) / n;
    const cw = prof.reduce((s, p) => s + p[2], 0) / n;
    for (let i = 0; i < n; i++) {
      const a = prof[i];
      const b = prof[(i + 1) % n];
      tri([cx, cy, cw], [a[0], a[1], a[2]], [b[0], b[1], b[2]], side);
      tri([cx, cy, -cw], [b[0], b[1], -b[2]], [a[0], a[1], -a[2]], side);
    }
  };
  // listed so that faces point outwards
  shell([[-2.25, 0.32, 0.86], [-2.35, 0.62, 0.9], [-2.2, 0.98, 0.88], [-1.55, 1.02, 0.9], [0.95, 0.98, 0.9], [2.0, 0.84, 0.86], [2.32, 0.6, 0.84], [2.25, 0.32, 0.84]], [], 0);
  shell([[-1.75, 1.0, 0.82], [-1.05, 1.47, 0.66], [0.1, 1.48, 0.66], [1.0, 0.97, 0.82]], [1, 0, 1, 1], 1);
  shell([[-0.55, 1.47, 0.32], [-0.5, 1.66, 0.3], [-0.2, 1.66, 0.3], [-0.15, 1.47, 0.32]], [5, 5, 5, 5], 5);
  for (const x of [-1.42, 1.42]) {
    const w: [number, number, number][] = Array.from({ length: 10 }, (_, i) => [x - 0.34 * Math.cos((i / 10) * 6.28318), 0.34 + 0.34 * Math.sin((i / 10) * 6.28318), 0.915]);
    shell(w, Array(10).fill(2), 2);
  }
  for (const z of [-0.62, 0.62]) {
    tri([2.33, 0.58, z + 0.2], [2.33, 0.58, z - 0.2], [2.24, 0.75, z - 0.2], 3);
    tri([2.33, 0.58, z + 0.2], [2.24, 0.75, z - 0.2], [2.24, 0.75, z + 0.2], 3);
    tri([-2.38, 0.66, z - 0.2], [-2.38, 0.66, z + 0.2], [-2.31, 0.84, z + 0.2], 4);
    tri([-2.38, 0.66, z - 0.2], [-2.31, 0.84, z + 0.2], [-2.31, 0.84, z - 0.2], 4);
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("aPart", new BufferAttribute(new Float32Array(part), 1));
  return g;
};

const measure = (r: Road) => {
  const cum = [0];
  for (let i = 2; i < r.pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]));
  return cum;
};

const DENSITY: Record<string, number> = { primary: 22, secondary: 19, tertiary: 30, residential: 36, unclassified: 60, motorway: 20, trunk: 20 };
const PAINT: [number, number, number][] = [[0.02, 0.02, 0.024], [0.03, 0.03, 0.035], [0.34, 0.35, 0.37], [0.6, 0.6, 0.6], [0.16, 0.02, 0.02], [0.03, 0.05, 0.12]];
const MAX_BODIES = 420;

/** Every car follows a real street in its real direction. Its place depends only on time. */
export const Traffic: React.FC<{ city: City }> = ({ city }) => {
  const camera = useThree((s) => s.camera);
  const { cars, lengths, lights, bodies } = useMemo(() => {
    const ls = city.roads.map(measure);
    const list: Car[] = [];
    city.roads.forEach((r, road) => {
      const gap = DENSITY[r.cls];
      const len = ls[road][ls[road].length - 1];
      if (!gap || len < 60) return;
      const fifth = r.name === "5th Avenue";
      for (let lane = 0; lane < r.lanes; lane++) {
        const across = -r.w / 2 + 0.6 + ((lane + 0.5) * (r.w - 1.2)) / r.lanes;
        // right-hand traffic: +across is the right side when driving along the way
        const dir = r.oneway !== 0 ? (r.oneway as 1 | -1) : across > 0 ? 1 : -1;
        const speed = (r.cls === "residential" ? 5 : 10) + 4 * random(`v${road}-${lane}`);
        const n = Math.floor(len / (fifth ? 15 : gap));
        for (let k = 0; k < n; k++) {
          if (random(`skip${road}-${lane}-${k}`) < 0.24) continue;
          const taxi = random(`taxi${road}-${lane}-${k}`) < 0.42;
          const paint = taxi ? ([0.85, 0.42, 0.02] as const) : PAINT[Math.floor(random(`p${road}-${lane}-${k}`) * PAINT.length)];
          list.push({ road, dir, offset: across, start: ((k + 0.6 * random(`s${road}-${lane}-${k}`)) / n) * len, speed, paint: [...paint, taxi ? 1 : 0] });
        }
      }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(list.length * 6), 3).setUsage(DynamicDrawUsage));
    g.setAttribute("aDir", new BufferAttribute(new Float32Array(list.length * 6), 3).setUsage(DynamicDrawUsage));
    const b = carGeometry();
    b.setAttribute("aCar", new InstancedBufferAttribute(new Float32Array(MAX_BODIES * 4), 4).setUsage(DynamicDrawUsage));
    b.setAttribute("aPaint", new InstancedBufferAttribute(new Float32Array(MAX_BODIES * 4), 4).setUsage(DynamicDrawUsage));
    return { cars: list, lengths: ls, lights: g, bodies: b };
  }, [city]);

  const [lightMaterial, bodyMaterial] = useMemo(
    () => [
      new ShaderMaterial({ uniforms: U, vertexShader: lightVertex, fragmentShader: lightFragment, blending: AdditiveBlending, transparent: true, depthWrite: false }),
      new ShaderMaterial({ uniforms: U, vertexShader: bodyVertex, fragmentShader: bodyFragment, side: 2 }),
    ],
    [],
  );

  useSceneTime(
    useCallback(
      (t) => {
        const pos = lights.getAttribute("position") as BufferAttribute;
        const dir = lights.getAttribute("aDir") as BufferAttribute;
        const car = bodies.getAttribute("aCar") as InstancedBufferAttribute;
        const paint = bodies.getAttribute("aPaint") as InstancedBufferAttribute;
        const { x: cx, y: cy, z: cz } = camera.position;
        const reach = cy < 260 ? 420 * 420 : 0;
        let near = 0;
        cars.forEach((c, n) => {
          const pts = city.roads[c.road].pts;
          const cum = lengths[c.road];
          const len = cum[cum.length - 1];
          const s = (((c.start + c.dir * c.speed * t) % len) + len) % len;
          let lo = 0;
          let hi = cum.length - 1;
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (cum[mid] <= s) lo = mid;
            else hi = mid;
          }
          const seg = cum[hi] - cum[lo] || 1;
          const tx = (pts[hi * 2] - pts[lo * 2]) / seg;
          const tz = (pts[hi * 2 + 1] - pts[lo * 2 + 1]) / seg;
          const x = pts[lo * 2] + tx * (s - cum[lo]) - tz * c.offset;
          const z = pts[lo * 2 + 1] + tz * (s - cum[lo]) + tx * c.offset;
          const hx = tx * c.dir;
          const hz = tz * c.dir;
          pos.setXYZ(n * 2, x + hx * 2.4, 0.68, z + hz * 2.4);
          pos.setXYZ(n * 2 + 1, x - hx * 2.45, 0.76, z - hz * 2.45);
          dir.setXYZ(n * 2, hx, hz, 1);
          dir.setXYZ(n * 2 + 1, hx, hz, 0);
          if (near < MAX_BODIES && (x - cx) ** 2 + (z - cz) ** 2 < reach) {
            car.setXYZW(near, x, z, hx, hz);
            paint.setXYZW(near++, ...c.paint);
          }
        });
        bodies.instanceCount = near;
        pos.needsUpdate = dir.needsUpdate = car.needsUpdate = paint.needsUpdate = true;
      },
      [bodies, camera, cars, city, lengths, lights],
    ),
  );

  return (
    <>
      <mesh geometry={bodies} material={bodyMaterial} frustumCulled={false} renderOrder={1} />
      <points geometry={lights} material={lightMaterial} frustumCulled={false} renderOrder={5} />
    </>
  );
};
