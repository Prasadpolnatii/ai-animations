import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { regionPoint } from "./TerrainRegion";
import { LonLat } from "../lib/geo";
import { TEMPLE_PLATFORM, WALLS } from "../ep/geoData";

/**
 * Procedural Jerusalem, c. AD 30, built on the "jerusalem" relief region.
 * Approximate and simplified, like a museum model: walls with towers, Herod's
 * Temple on its platform, the Antonia, Herod's palace with its three towers,
 * a few thousand limestone houses, olive groves on the Mount of Olives.
 * 1 scene unit = 1 km; terrain heights are exaggerated 2.2x, buildings 1.4x.
 */

const R = "jerusalem" as const;
const VZ = 1.4 / 1000; // metres of building height -> scene units
const M = 1 / 1000; // metres of footprint -> scene units

/** The "second wall" (AD 30): enclosed the northern suburb, left Golgotha outside. */
export const SECOND_WALL: LonLat[] = [
  [35.229, 31.7766], [35.231, 31.7778], [35.2313, 31.7797], [35.2324, 31.7806], [35.2337, 31.7806],
];
const SECOND_DISTRICT: LonLat[] = [...SECOND_WALL, [35.2346, 31.7798], [35.2345, 31.7772], [35.2325, 31.7768], [35.23, 31.7766]];
const PALACE_BOX = { lon: [35.2277, 35.2292], lat: [31.7741, 31.7768] };
const TEMPLE_SITE: LonLat = [35.2353, 31.778];

// --- small geometry helpers --------------------------------------------------

const inPoly = ([x, y]: LonLat, poly: LonLat[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const KM_LON = 94.62, KM_LAT = 110.9; // km per degree at 31.78 N
const offset = ([lon, lat]: LonLat, eastM: number, northM: number): LonLat => [lon + eastM / 1000 / KM_LON, lat + northM / 1000 / KM_LAT];
const distM = (a: LonLat, b: LonLat) => Math.hypot((a[0] - b[0]) * KM_LON, (a[1] - b[1]) * KM_LAT) * 1000;
const distToSegM = (p: LonLat, a: LonLat, b: LonLat) => {
  const px = (p[0] - a[0]) * KM_LON, py = (p[1] - a[1]) * KM_LAT, bx = (b[0] - a[0]) * KM_LON, by = (b[1] - a[1]) * KM_LAT;
  const s = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by)));
  return Math.hypot(px - s * bx, py - s * by) * 1000;
};
const nearPolyline = (p: LonLat, line: LonLat[], m: number) => line.some((a, i) => i < line.length - 1 && distToSegM(p, a, line[i + 1]) < m);

const ground = (p: LonLat) => regionPoint(R, p, 0).y;

type Box = { p: LonLat; w: number; d: number; h: number; rot?: number; color: string; base?: number };

/** Box on the terrain: footprint w (east) x d (north) metres, h metres tall above the highest corner. */
const placeBox = (b: Box) => {
  const c = regionPoint(R, b.p, 0);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    const r = b.rot ?? 0;
    const ex = (sx * b.w) / 2, ny = (sy * b.d) / 2;
    return ground(offset(b.p, ex * Math.cos(r) - ny * Math.sin(r), ex * Math.sin(r) + ny * Math.cos(r)));
  });
  const lo = Math.min(...corners, c.y) - 0.004;
  const top = (b.base ?? Math.max(...corners, c.y)) + b.h * VZ;
  return { x: c.x, z: c.z, y0: lo, y1: top };
};

const LIME = ["#f1eadb", "#ebe2cd", "#e4d8bd", "#f5efe3", "#ddd0b3", "#e8dcc2"];

// --- the model -------------------------------------------------------------

type Built = {
  boxes: { m: THREE.Matrix4; c: THREE.Color }[];
  gold: THREE.Matrix4[];
  trees: { m: THREE.Matrix4; c: THREE.Color }[];
  lamps: number[];
  torches: number[];
  platform: THREE.BufferGeometry;
};

const boxMatrix = (x: number, z: number, y0: number, y1: number, w: number, d: number, rot = 0) => {
  const m = new THREE.Matrix4();
  m.compose(
    new THREE.Vector3(x, (y0 + y1) / 2, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot),
    new THREE.Vector3(w * M, Math.max(0.0005, y1 - y0), d * M),
  );
  return m;
};

let CACHE: Built | null = null;

const build = (): Built => {
  if (CACHE) return CACHE;
  const boxes: Built["boxes"] = [];
  const gold: THREE.Matrix4[] = [];
  const trees: Built["trees"] = [];
  const lamps: number[] = [];
  const torches: number[] = [];
  const add = (b: Box, lamp = 0) => {
    const q = placeBox(b);
    // Scene rotation: our rot turns east toward north (counter-clockwise seen from above).
    boxes.push({ m: boxMatrix(q.x, q.z, q.y0, q.y1, b.w, b.d, b.rot ?? 0), c: new THREE.Color(b.color) });
    if (lamp > 0 && random(`lamp${q.x}${q.z}`) < lamp) lamps.push(q.x + (random(`lx${q.x}`) - 0.5) * b.w * M, q.y1 + 0.0015, q.z + (random(`lz${q.z}`) - 0.5) * b.d * M);
    return q;
  };

  // Temple platform: flat top at the Dome-of-the-Rock level, sides down to the valleys.
  const plat = TEMPLE_PLATFORM.map((p) => regionPoint(R, p, 0));
  const topY = ground(TEMPLE_SITE) + 0.002;
  const shape = new THREE.Shape(plat.map((v) => new THREE.Vector2(v.x, v.z)));
  const lowY = Math.min(...plat.map((v) => v.y)) - 0.06;
  const platform = new THREE.ExtrudeGeometry(shape, { depth: topY - lowY, bevelEnabled: false });
  platform.rotateX(Math.PI / 2); // shape XY -> XZ, extrusion along -Y
  platform.translate(0, topY, 0);

  // Porticoes along the platform edges; the Royal Stoa on the south side.
  const pc = TEMPLE_PLATFORM.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]) as LonLat;
  TEMPLE_PLATFORM.forEach((a, i) => {
    const b = TEMPLE_PLATFORM[(i + 1) % 4];
    const len = distM(a, b);
    const ang = Math.atan2((b[1] - a[1]) * KM_LAT, (b[0] - a[0]) * KM_LON);
    const south = i === 2; // edge [35.2374,31.7763] -> [35.2346,31.776]
    const w = south ? 34 : 15;
    const mid: LonLat = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const toC = [pc[0] - mid[0], pc[1] - mid[1]];
    const nrm = Math.hypot(toC[0] * KM_LON, toC[1] * KM_LAT) * 1000;
    const inset = offset(mid, ((toC[0] * KM_LON * 1000) / nrm) * (w / 2 + 2), ((toC[1] * KM_LAT * 1000) / nrm) * (w / 2 + 2));
    add({ p: inset, w: len - 10, d: w, h: south ? 30 : 13, rot: ang, color: south ? "#ece4cf" : "#e3d9c0", base: topY });
    add({ p: inset, w: len - 10, d: w + 2, h: (south ? 30 : 13) + 1.2, rot: ang, color: "#b9a786", base: topY + (south ? 29 : 12) * VZ });
  });

  // Inner courts, sanctuary (facing east), altar.
  const rot = -0.04;
  add({ p: offset(TEMPLE_SITE, 15, 0), w: 190, d: 120, h: 3, rot, color: "#efe8d6", base: topY });
  for (const [e, n, w, d] of [[15, 61, 190, 4], [15, -61, 190, 4], [-80, 0, 4, 120], [110, 0, 4, 120]] as const)
    add({ p: offset(TEMPLE_SITE, e, n), w, d, h: 14, rot, color: "#e7dfca", base: topY });
  const sTop = topY + 3 * VZ;
  const SK = 1.35; // sanctuary drawn ~1.35x, like a museum model, so it reads from afar
  add({ p: offset(TEMPLE_SITE, -12 * SK, 0), w: 50 * SK, d: 32 * SK, h: 46 * SK, rot, color: "#fbf8f1", base: sTop });
  const porch = add({ p: offset(TEMPLE_SITE, 17 * SK, 0), w: 10 * SK, d: 52 * SK, h: 52 * SK, rot, color: "#fdfbf6", base: sTop });
  add({ p: offset(TEMPLE_SITE, 22.6 * SK, 0), w: 1.5, d: 12 * SK, h: 30 * SK, rot, color: "#3a2a18", base: sTop });
  gold.push(boxMatrix(porch.x + 0.0012, porch.z, porch.y1 - 0.005, porch.y1 + 0.0012, 11.5 * SK, 53 * SK, rot));
  const body = placeBox({ p: offset(TEMPLE_SITE, -12 * SK, 0), w: 50 * SK, d: 32 * SK, h: 46 * SK, rot, color: "", base: sTop });
  gold.push(boxMatrix(body.x, body.z, body.y1 - 0.003, body.y1 + 0.0012, 51 * SK, 33 * SK, rot));
  add({ p: offset(TEMPLE_SITE, 52, 0), w: 16, d: 16, h: 5, rot, color: "#ddd3bd", base: sTop });

  // Antonia fortress at the platform's NW corner, four towers.
  const ant: LonLat = [35.2347, 31.7811];
  const antRot = Math.atan2((31.7804 - 31.7808) * KM_LAT, (35.2369 - 35.2338) * KM_LON);
  add({ p: ant, w: 110, d: 45, h: 20, rot: antRot, color: "#d8cbaa" }, 0.6);
  for (const [e, n, h] of [[-50, 18, 30], [50, 18, 30], [-50, -18, 30], [50, -18, 42]] as const)
    add({ p: offset(ant, e, n), w: 16, d: 16, h, rot: antRot, color: "#cfc09d" }, 1);

  // Herod's palace: two wings, gardens, perimeter wall, three towers at its north end.
  const pal: LonLat = [(PALACE_BOX.lon[0] + PALACE_BOX.lon[1]) / 2, (PALACE_BOX.lat[0] + PALACE_BOX.lat[1]) / 2];
  add({ p: offset(pal, 0, 80), w: 115, d: 45, h: 16, color: "#e8dcc0" }, 0.8);
  add({ p: offset(pal, 0, -85), w: 115, d: 45, h: 16, color: "#e8dcc0" }, 0.8);
  add({ p: pal, w: 95, d: 90, h: 0.6, color: "#5f7045" });
  for (const [e, n, w, d] of [[0, 148, 140, 4], [0, -148, 140, 4], [-70, 0, 4, 296], [70, 0, 4, 296]] as const)
    add({ p: offset(pal, e, n), w, d, h: 11, color: "#d6c8a8" });
  for (const [e, h, s] of [[-52, 40, 17], [-8, 46, 21], [40, 28, 14]] as const) {
    const q = add({ p: offset(pal, e, 162), w: s, d: s, h, color: "#d2c3a0" }, 1);
    torches.push(q.x, q.y1 + 0.002, q.z);
  }
  // Hasmonean palace above the Xystus.
  add({ p: [35.2322, 31.7766], w: 60, d: 40, h: 15, color: "#e1d5b8" }, 0.7);

  // City walls with towers, stepped to follow the ground.
  const wall = (line: LonLat[], every = 70) => {
    let run = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1];
      const len = distM(a, b);
      const n = Math.max(1, Math.ceil(len / 22));
      const ang = Math.atan2((b[1] - a[1]) * KM_LAT, (b[0] - a[0]) * KM_LON);
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) / n;
        const p: LonLat = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
        add({ p, w: len / n + 1, d: 5, h: 11, rot: ang, color: "#cbbd9b" });
        run += len / n;
        if (run > every) {
          run = 0;
          const q = add({ p, w: 11, d: 11, h: 17, rot: ang, color: "#c4b591" });
          torches.push(q.x, q.y1 + 0.002, q.z);
        }
      }
    }
  };
  wall(WALLS);
  wall(SECOND_WALL);

  // Houses: a jittered grid inside the walls, bigger villas in the upper city.
  const streets: LonLat[][] = [
    [[35.2302, 31.7815], [35.2318, 31.7785], [35.2322, 31.7755], [35.2325, 31.773], [35.2332, 31.7705]], // Tyropoeon street
    [[35.2292, 31.7766], [35.2345, 31.7768]], // along the first wall
    [[35.2285, 31.7735], [35.2365, 31.7738]],
    [[35.2296, 31.7718], [35.2305, 31.7755]],
  ];
  const step = 13;
  const lon0 = 35.2266, lon1 = 35.2375, lat0 = 31.7699, lat1 = 31.781;
  for (let lat = lat0; lat < lat1; lat += step / 1000 / KM_LAT)
    for (let lon = lon0; lon < lon1; lon += step / 1000 / KM_LON) {
      const key = `${lon.toFixed(5)}${lat.toFixed(5)}`;
      const p: LonLat = [lon + (random(`hx${key}`) - 0.5) * 0.00005, lat + (random(`hy${key}`) - 0.5) * 0.00004];
      const inside = inPoly(p, WALLS) || inPoly(p, SECOND_DISTRICT);
      if (!inside || inPoly(p, TEMPLE_PLATFORM)) continue;
      if (p[0] > PALACE_BOX.lon[0] - 0.0001 && p[0] < PALACE_BOX.lon[1] + 0.0001 && p[1] > PALACE_BOX.lat[0] - 0.0001 && p[1] < PALACE_BOX.lat[1] + 0.0002) continue;
      if (distM(p, [35.2347, 31.7811]) < 75 || distM(p, [35.2322, 31.7766]) < 40) continue;
      if (streets.some((s) => nearPolyline(p, s, 6))) continue;
      if (nearPolyline(p, WALLS, 9) || nearPolyline(p, SECOND_WALL, 9) || nearPolyline(p, TEMPLE_PLATFORM.concat([TEMPLE_PLATFORM[0]]), 12)) continue;
      const r = random(`h${key}`);
      if (r < 0.12) continue; // courtyards and lanes
      const upper = p[0] < 35.2318 && p[1] < 31.7766;
      const w = upper ? 15 + random(`w${key}`) * 9 : 8 + random(`w${key}`) * 5;
      const d = upper ? 14 + random(`d${key}`) * 8 : 8 + random(`d${key}`) * 5;
      const h = (upper ? 8 : 5) + Math.floor(random(`s${key}`) * 2) * 3.5;
      const col = LIME[Math.floor(random(`c${key}`) * LIME.length)];
      add({ p, w: Math.min(w, step - 1.5), d: Math.min(d, step - 1.5), h, rot: (random(`r${key}`) - 0.5) * 0.12, color: col }, 0.28);
    }

  // Olive groves: Mount of Olives slopes, Kidron, a few round Golgotha / the tombs.
  const grove = (c: LonLat, rx: number, ry: number, n: number, seed: string) => {
    for (let i = 0; i < n; i++) {
      const a = random(`${seed}a${i}`) * Math.PI * 2, rr = Math.sqrt(random(`${seed}r${i}`));
      const p = offset(c, Math.cos(a) * rr * rx, Math.sin(a) * rr * ry);
      if (inPoly(p, WALLS) || inPoly(p, SECOND_DISTRICT)) continue;
      const v = regionPoint(R, p, 0);
      const s = (3.2 + random(`${seed}s${i}`) * 2.6) * M;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(v.x, v.y + s * 0.9, v.z), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.85, s));
      const c2 = new THREE.Color("#7a8a52").offsetHSL(0, 0, (random(`${seed}c${i}`) - 0.5) * 0.1);
      trees.push({ m, c: c2 });
    }
  };
  grove([35.2425, 31.7785], 650, 850, 1100, "olives");
  grove([35.2385, 31.7765], 110, 480, 160, "kidron");
  grove([35.2292, 31.7788], 90, 70, 60, "golgotha");
  grove([35.2245, 31.776], 300, 450, 140, "west");

  CACHE = { boxes, gold, trees, lamps, torches, platform };
  return CACHE;
};

const Instanced: React.FC<{ items: { m: THREE.Matrix4; c: THREE.Color }[]; geom: THREE.BufferGeometry; night: boolean }> = ({ items, geom, night }) => {
  const mesh = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.95, metalness: 0, flatShading: true,
      emissive: night ? "#1a1d2a" : "#5a5040", emissiveIntensity: night ? 0.6 : 0.55,
    });
    const im = new THREE.InstancedMesh(geom, mat, items.length);
    items.forEach((it, i) => {
      im.setMatrixAt(i, it.m);
      im.setColorAt(i, night ? it.c.clone().multiplyScalar(0.85) : it.c);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  }, [items, geom, night]);
  return <primitive object={mesh} />;
};

const BOX = new THREE.BoxGeometry(1, 1, 1);
const TREE = new THREE.IcosahedronGeometry(1, 0);

export type CityMood = "day" | "dusk" | "night";

export const JerusalemCity: React.FC<{ mood?: CityMood; lamps?: number }> = ({ mood = "day", lamps }) => {
  const b = build();
  const night = mood === "night";
  const lampAmt = lamps ?? (night ? 1 : mood === "dusk" ? 0.35 : 0);
  const lampGeom = useMemo(() => {
    const n = Math.floor((b.lamps.length / 3) * lampAmt);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(b.lamps.slice(0, n * 3), 3));
    return g;
  }, [b, lampAmt]);
  const torchGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(b.torches, 3));
    return g;
  }, [b]);
  const goldMesh = useMemo(() => {
    const im = new THREE.InstancedMesh(
      BOX,
      new THREE.MeshStandardMaterial({ color: "#e0ad45", metalness: 0.55, roughness: 0.35, emissive: "#6b4a12", emissiveIntensity: night ? 0.25 : 0.4 }),
      b.gold.length,
    );
    b.gold.forEach((m, i) => im.setMatrixAt(i, m));
    return im;
  }, [b, night]);
  return (
    <group>
      <mesh geometry={b.platform}>
        <meshStandardMaterial color={night ? "#cfc6b0" : "#e2d8bf"} roughness={0.95} flatShading />
      </mesh>
      <Instanced items={b.boxes} geom={BOX} night={night} />
      <Instanced items={b.trees} geom={TREE} night={night} />
      <primitive object={goldMesh} />
      {lampAmt > 0 ? (
        <points geometry={lampGeom}>
          <pointsMaterial color="#ffb556" size={night ? 4.5 : 3.2} sizeAttenuation={false} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
      ) : null}
      {mood !== "day" ? (
        <points geometry={torchGeom}>
          <pointsMaterial color="#ff9a3c" size={night ? 7 : 5} sizeAttenuation={false} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
      ) : null}
    </group>
  );
};
