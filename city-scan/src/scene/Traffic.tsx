import { useLayoutEffect, useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, ShaderMaterial } from "three";
import { random, useCurrentFrame } from "remotion";
import { FPS } from "../film/timeline";
import { COMMON } from "./glsl";
import { U } from "./uniforms";
import type { City, Road } from "./useCity";

type Car = { road: number; dir: 1 | -1; offset: number; start: number; speed: number };

const vertex = /* glsl */ `
${COMMON}
attribute vec3 aDir; // heading x, heading z, 1 = headlight / 0 = tail light
varying vec3 vC; varying vec3 vW;
void main(){
  vW = position;
  vec4 mv = viewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  float dist = -mv.z;
  vec3 toCam = normalize(cameraPosition - position);
  float facing = dot(normalize(vec3(aDir.xy, 0.).xzy), toCam) * (aDir.z > .5 ? 1. : -1.);
  float vis = .30 + .95 * smoothstep(-.05, .85, facing);
  float want = 1.9 * projectionMatrix[1][1] * uResolution.y * .5 / max(dist, 1.);
  float size = clamp(want, 2.6, 90.);
  float dim = clamp(want / size, .30, 1.);
  gl_PointSize = size;
  vC = (aDir.z > .5 ? vec3(1., .84, .62) * 2.3 : vec3(1., .075, .03) * 2.6) * vis * dim * smoothstep(2900., 1700., length(position.xz));
}`;
const fragment = /* glsl */ `
${COMMON}
varying vec3 vC; varying vec3 vW;
void main(){
  float r = length(gl_PointCoord - .5) * 2.;
  float a = exp(-r * r * 4.5) * (1. - smoothstep(.8, 1., r));
  float veil = 1. - length(haze(vec3(0.), vW, cameraPosition)) / .13;
  gl_FragColor = vec4(vC * a * clamp(veil, .0, 1.), 1.);
}`;

const measure = (r: Road) => {
  const cum = [0];
  for (let i = 2; i < r.pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]));
  return cum;
};

const DENSITY: Record<string, number> = { primary: 24, secondary: 21, tertiary: 34, residential: 40, unclassified: 60, motorway: 22, trunk: 22 };

/** Every car follows a real street in its real direction. Position depends only on the frame. */
export const Traffic: React.FC<{ city: City }> = ({ city }) => {
  const frame = useCurrentFrame();
  const { cars, lengths, geometry } = useMemo(() => {
    const ls = city.roads.map(measure);
    const list: Car[] = [];
    city.roads.forEach((r, road) => {
      const gap = DENSITY[r.cls];
      const len = ls[road][ls[road].length - 1];
      if (!gap || len < 60) return;
      for (let lane = 0; lane < r.lanes; lane++) {
        const across = -r.w / 2 + 0.6 + ((lane + 0.5) * (r.w - 1.2)) / r.lanes;
        // right-hand traffic: +across is the right side when driving along the way
        const dir = r.oneway !== 0 ? (r.oneway as 1 | -1) : across > 0 ? 1 : -1;
        const speed = (r.cls === "residential" ? 6 : 10) + 4 * random(`v${road}-${lane}`);
        const n = Math.floor(len / gap);
        for (let k = 0; k < n; k++) {
          if (random(`skip${road}-${lane}-${k}`) < 0.24) continue;
          list.push({ road, dir, offset: across, start: ((k + 0.8 * random(`s${road}-${lane}-${k}`)) / n) * len, speed });
        }
      }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(list.length * 6), 3).setUsage(DynamicDrawUsage));
    g.setAttribute("aDir", new BufferAttribute(new Float32Array(list.length * 6), 3).setUsage(DynamicDrawUsage));
    return { cars: list, lengths: ls, geometry: g };
  }, [city]);

  const material = useMemo(
    () => new ShaderMaterial({ uniforms: U, vertexShader: vertex, fragmentShader: fragment, blending: AdditiveBlending, transparent: true, depthWrite: false }),
    [],
  );

  useLayoutEffect(() => {
    const pos = geometry.getAttribute("position") as BufferAttribute;
    const dir = geometry.getAttribute("aDir") as BufferAttribute;
    const t = frame / FPS;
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
      const f = (s - cum[lo]) / seg;
      const tx = (pts[hi * 2] - pts[lo * 2]) / seg;
      const tz = (pts[hi * 2 + 1] - pts[lo * 2 + 1]) / seg;
      const x = pts[lo * 2] + tx * seg * f - tz * c.offset;
      const z = pts[lo * 2 + 1] + tz * seg * f + tx * c.offset;
      const hx = tx * c.dir;
      const hz = tz * c.dir;
      pos.setXYZ(n * 2, x + hx * 2.2, 0.75, z + hz * 2.2);
      pos.setXYZ(n * 2 + 1, x - hx * 2.2, 0.85, z - hz * 2.2);
      dir.setXYZ(n * 2, hx, hz, 1);
      dir.setXYZ(n * 2 + 1, hx, hz, 0);
    });
    pos.needsUpdate = true;
    dir.needsUpdate = true;
  }, [cars, city, frame, geometry, lengths]);

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />;
};
