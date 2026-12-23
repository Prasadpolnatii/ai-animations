// Turns the cached OpenStreetMap data into compact geometry for the renderer.
// Units are meters. The hero landmark is 0,0. x = east, z = south, y = up.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import earcut from "earcut";
import { buildStreetKit } from "./street-kit.mjs";

const root = new URL("..", import.meta.url).pathname;
const cfg = JSON.parse(readFileSync(`${root}place.config.json`, "utf8"));
const load = (f) => JSON.parse(gunzipSync(readFileSync(`${root}data/raw/${f}`)).toString()).elements;

const LEVEL = 3.4;
const M_LAT = 111132.95 - 559.85 * Math.cos((2 * cfg.origin.lat * Math.PI) / 180);
const M_LON = 111412.84 * Math.cos((cfg.origin.lat * Math.PI) / 180) - 93.5 * Math.cos((3 * cfg.origin.lat * Math.PI) / 180);
const project = (p) => [(p.lon - cfg.origin.lon) * M_LON, -(p.lat - cfg.origin.lat) * M_LAT];

// ---------------------------------------------------------------- helpers
const hash = (n, salt = 0) => {
  let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul((salt + 1) | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const num = (v) => {
  if (v === undefined) return undefined;
  const m = String(v).replace(",", ".").match(/-?[\d.]+/);
  if (!m) return undefined;
  const n = parseFloat(m[0]);
  if (!Number.isFinite(n)) return undefined;
  return /'|ft/.test(v) ? n * 0.3048 : n;
};
const signedArea = (r) => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
};
const centroid = (r) => {
  let x = 0, z = 0, a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const c = r[j][0] * r[i][1] - r[i][0] * r[j][1];
    a += c;
    x += (r[j][0] + r[i][0]) * c;
    z += (r[j][1] + r[i][1]) * c;
  }
  return Math.abs(a) < 1e-6 ? r[0] : [x / (3 * a), z / (3 * a)];
};
const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
const bounds = (r) => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, z] of r) (a = Math.min(a, x)), (b = Math.min(b, z)), (c = Math.max(c, x)), (d = Math.max(d, z));
  return [a, b, c, d];
};
// Open ring, wound so that wall normals face outwards, without duplicate or collinear points.
const cleanRing = (geom, tol) => {
  let r = geom.filter(Boolean).map(project);
  if (r.length > 1 && Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.05) r.pop();
  r = r.filter((p, i) => i === 0 || Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) > 0.05);
  for (let changed = true; changed && r.length > 3; ) {
    changed = false;
    for (let i = 0; i < r.length && r.length > 3; i++) {
      const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const d = len < 1e-6 ? 0 : Math.abs((c[0] - a[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (c[1] - a[1])) / len;
      if (d < tol) {
        r.splice(i, 1);
        changed = true;
      }
    }
  }
  return r;
};

// ---------------------------------------------------------------- output buffers
class Mesh {
  constructor(attrs) {
    this.attrs = attrs;
    this.stride = attrs.reduce((s, a) => s + a[1], 0);
    this.v = [];
    this.i = [];
    this.n = 0;
  }
  push(...vals) {
    if (vals.length !== this.stride) throw new Error(`stride ${vals.length} != ${this.stride}`);
    for (const x of vals) this.v.push(x);
    return this.n++;
  }
}
const KIND = { WALL: 0, ROOF: 1, CROWN: 2, WOOD: 3, HERO: 4 };
// aA = u along wall, wall length, base height, top height. aB = seed, kind, hero-local height, detail
const solid = new Mesh([["position", 3], ["normal", 3], ["aA", 4], ["aB", 4], ["aC", 3]]);
const edges = new Mesh([["position", 3], ["aB", 4], ["aC", 3]]);
const ground = new Mesh([["position", 3], ["aG", 4]]);
const props = new Mesh([["position", 3], ["normal", 3], ["aT", 4], ["aCol", 3]]);
const wallList = [];

const collision = [];
const stats = { buildings: 0, measured: 0, levels: 0, estimated: 0, context: 0 };

const emitRoof = (rings, y, b, kind) => {
  const flat = [], holes = [];
  rings.forEach((r, k) => {
    if (k) holes.push(flat.length / 2);
    for (const p of r) flat.push(p[0], p[1]);
  });
  const tri = earcut(flat, holes);
  const base = solid.n;
  for (let i = 0; i < flat.length; i += 2) solid.push(flat[i], y, flat[i + 1], 0, 1, 0, flat[i], flat[i + 1], y, y, b.seed, kind, b.top, b.detail, ...b.c);
  for (let i = 0; i < tri.length; i += 3) {
    const [p, q, r] = [tri[i], tri[i + 1], tri[i + 2]];
    // make every roof triangle face up
    const cross = (flat[q * 2] - flat[p * 2]) * (flat[r * 2 + 1] - flat[p * 2 + 1]) - (flat[q * 2 + 1] - flat[p * 2 + 1]) * (flat[r * 2] - flat[p * 2]);
    if (cross < 0) solid.i.push(base + p, base + q, base + r);
    else solid.i.push(base + p, base + r, base + q);
  }
};
const line = (a, b, info, fade = 1) => {
  const aB = [info.seed, fade, info.top, info.detail];
  edges.i.push(edges.push(...a, ...aB, ...info.c), edges.push(...b, ...aB, ...info.c));
};
const emitWalls = (rings, y0, y1, b, kind, withEdges) => {
  for (const [k, ring] of rings.entries()) {
    // outer rings one way round, holes the other
    const r = signedArea(ring) > 0 === (k === 0) ? ring : [...ring].reverse();
    const n = r.length;
    for (let i = 0; i < n; i++) {
      const p = r[i], q = r[(i + 1) % n], prev = r[(i + n - 1) % n];
      const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const nx = dz / len, nz = -dx / len;
      if (withEdges && b.detail > 0.5 && y0 < 1) wallList.push({ p, q, nx, nz, len, y0, y1 });
      const wallSeed = (b.seed + i * 0.0137) % 1;
      const vert = (x, y, z, u) => solid.push(x, y, z, nx, 0, nz, u, len, y0, y1, wallSeed, kind, b.top, b.detail, ...b.c);
      const v0 = vert(p[0], y0, p[1], 0), v1 = vert(q[0], y0, q[1], len), v2 = vert(q[0], y1, q[1], len), v3 = vert(p[0], y1, p[1], 0);
      solid.i.push(v0, v2, v1, v0, v3, v2);
      if (!withEdges) continue;
      line([p[0], y1, p[1]], [q[0], y1, q[1]], b);
      const ax = p[0] - prev[0], az = p[1] - prev[1], al = Math.hypot(ax, az) || 1;
      if ((ax * dx + az * dz) / (al * len) < 0.86 && b.detail > 0.5) line([p[0], y0, p[1]], [p[0], y1, p[1]], b, 0.6);
    }
  }
};
const triFace = (a, b, c, info, kind, seed = info.seed) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  n = n.map((x) => x / l);
  const y0 = Math.min(a[1], b[1], c[1]), y1 = Math.max(a[1], b[1], c[1]);
  const i = [a, b, c].map((p) => solid.push(...p, ...n, 0, 1, y0, y1, seed, kind, info.top, info.detail, ...info.c));
  solid.i.push(...i);
};
// Rings scaled towards the centre: pyramids, spires and domes.
const emitCrown = (ring, y0, y1, b, profile, kind) => {
  const r = signedArea(ring) > 0 ? ring : [...ring].reverse();
  const [cx, cz] = centroid(r);
  const at = (p, s, y) => [cx + (p[0] - cx) * s, y, cz + (p[1] - cz) * s];
  for (let k = 0; k < profile.length - 1; k++) {
    const [s0, t0] = profile[k], [s1, t1] = profile[k + 1];
    const ya = y0 + (y1 - y0) * t0, yb = y0 + (y1 - y0) * t1;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      triFace(at(p, s0, ya), at(q, s1, yb), at(q, s0, ya), b, kind);
      if (s1 > 0.01) triFace(at(p, s0, ya), at(p, s1, yb), at(q, s1, yb), b, kind);
      line(at(p, s0, ya), at(p, s1, yb), b, 0.7);
    }
  }
};
const box = (cx, cz, ux, uz, w, d, y0, y1, b, kind = KIND.ROOF) => {
  const r = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, c]) => [cx + ux * a - uz * c, cz + uz * a + ux * c]);
  const info = { ...b };
  emitWalls([r], y0, y1, info, kind, false);
  emitRoof([r], y1, info, kind);
};
const tank = (cx, cz, y, s, b) => {
  const N = 9, rad = 1.9 * s, legs = 2.6 * s, h = 3.6 * s;
  const p = (i, r, yy) => [cx + Math.cos((i / N) * 6.28318) * r, yy, cz + Math.sin((i / N) * 6.28318) * r];
  for (let i = 0; i < N; i++) {
    const a = p(i, rad, y + legs), c = p(i + 1, rad, y + legs), a1 = p(i, rad, y + legs + h), c1 = p(i + 1, rad, y + legs + h);
    triFace(a, a1, c1, b, KIND.WOOD);
    triFace(a, c1, c, b, KIND.WOOD);
    triFace(p(i, rad * 1.12, y + legs + h), [cx, y + legs + h + 1.6 * s, cz], p(i + 1, rad * 1.12, y + legs + h), b, KIND.WOOD);
  }
  for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(cx + a * rad * 0.62, cz + c * rad * 0.62, 1, 0, 0.13 * s, 0.13 * s, y, y + legs, b, KIND.WOOD);
};
const roofClutter = (ring, y, b, id) => {
  const area = Math.abs(signedArea(ring));
  if (area < 110) return;
  let best = 0, ux = 1, uz = 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > best) (best = l), (ux = (q[0] - p[0]) / l), (uz = (q[1] - p[1]) / l);
  });
  const [x0, z0, x1, z1] = bounds(ring);
  const fits = (x, z, r) => [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, r * 0.7]].every(([a, c]) => inside(ring, x + a, z + c));
  const spot = (salt, r) => {
    for (let k = 0; k < 10; k++) {
      const x = x0 + (x1 - x0) * (0.12 + 0.76 * hash(id, salt + k * 2)), z = z0 + (z1 - z0) * (0.12 + 0.76 * hash(id, salt + k * 2 + 1));
      if (fits(x, z, r)) return [x, z];
    }
  };
  const s = Math.min(1, Math.sqrt(area) / 40);
  const bulk = spot(10, 6 * s);
  if (bulk) box(bulk[0], bulk[1], ux, uz, 4.6 * s, 3.2 * s, y, y + 3.4 + 2.5 * hash(id, 5), b);
  const units = Math.min(7, Math.floor(area / 170));
  for (let k = 0; k < units; k++) {
    const p = spot(60 + k * 22, 2.2);
    if (p) box(p[0], p[1], ux, uz, 0.9 + hash(id, 90 + k), 0.8 + 0.6 * hash(id, 120 + k), y, y + 1.1 + 1.2 * hash(id, 140 + k), b);
  }
  if (y > 18 && y < 150 && hash(id, 3) < 0.62) {
    const p = spot(300, 2.6);
    if (p) tank(p[0], p[1], y, 0.9 + 0.35 * hash(id, 4), b);
  }
};

// ---------------------------------------------------------------- heights
const heightOf = (t, id, area) => {
  const h = num(t.height);
  if (h > 1) return [h, "measured"];
  const lv = num(t["building:levels"]);
  if (lv > 0) return [lv * LEVEL + (num(t["roof:height"]) ?? 0), "levels"];
  return [Math.min(24, 6 + 13 * hash(id, 1) + Math.min(5, area / 250)), "estimated"];
};
const minHeightOf = (t) => num(t.min_height) ?? (num(t["building:min_level"]) ?? 0) * LEVEL;

const emitVolume = (rings, t, y0, y1, b, id, core) => {
  const shape = t["roof:shape"];
  const pointy = shape === "pyramidal" || shape === "dome" || shape === "round" || shape === "cone";
  const area = Math.abs(signedArea(rings[0]));
  let rh = num(t["roof:height"]) ?? 0;
  if (pointy && !rh) rh = Math.min((y1 - y0) * 0.5, Math.sqrt(area) * 0.45);
  const eaves = pointy ? Math.max(y0, y1 - rh) : y1;
  const kind = b.hero ? KIND.HERO : KIND.WALL;
  if (eaves - y0 > 0.15) emitWalls(rings, y0, eaves, b, kind, core || y1 > 40);
  if (pointy && rings.length === 1) {
    const dome = [0, 1, 2, 3, 4, 5].map((k) => [Math.cos((k / 5) * 1.5708), Math.sin((k / 5) * 1.5708)]);
    emitCrown(rings[0], eaves, y1, b, shape === "pyramidal" || shape === "cone" ? [[1, 0], [0, 1]] : dome, KIND.CROWN);
  } else {
    emitRoof(rings, y1, b, KIND.ROOF);
    if (core && y1 - y0 > 4) roofClutter(rings[0], y1, b, id);
    if (!core && area > 260) {
      // From this far away one plant room is enough
      const s = Math.min(1.2, Math.sqrt(area) / 34), [cx, cz] = centroid(rings[0]);
      if (inside(rings[0], cx + 5 * s, cz) && inside(rings[0], cx - 5 * s, cz)) box(cx, cz, 0.875, 0.484, 4.5 * s, 3 * s, y1, y1 + 4, b);
    }
  }
};

// ---------------------------------------------------------------- core buildings
const core = load("core.json.gz");
const coreIds = new Set(core.map((e) => e.id));
const files = readdirSync(`${root}data/raw`);
const around = new Map();
for (const f of files.filter((n) => /^(context|parts)_/.test(n))) for (const e of load(f)) if (!coreIds.has(e.id)) around.set(e.id, e);
const parts = [];
const outlines = [];
for (const e of [...core, ...around.values()]) {
  const far = around.has(e.id);
  const t = e.tags ?? {};
  if (!t.building && !t["building:part"]) continue;
  if (t.location === "underground" || t.building === "roof" || t.building === "construction_fence") continue;
  let polys = [];
  if (e.type === "way" && e.geometry) {
    const r = cleanRing(e.geometry, far ? 0.6 : 0.08);
    if (r.length > 2) polys = [[r]];
  } else if (e.type === "relation" && e.members) {
    // stitch member ways into closed rings
    const stitch = (role) => {
      const segs = e.members.filter((m) => m.type === "way" && m.geometry && (m.role || "outer") === role).map((m) => [...m.geometry]);
      const out = [], same = (a, b) => a.lat === b.lat && a.lon === b.lon;
      while (segs.length) {
        const cur = segs.shift();
        for (let go = true; go && !same(cur[0], cur.at(-1)); ) {
          go = false;
          for (let i = 0; i < segs.length; i++) {
            if (same(segs[i][0], cur.at(-1))) cur.push(...segs[i].slice(1));
            else if (same(segs[i].at(-1), cur.at(-1))) cur.push(...segs[i].reverse().slice(1));
            else continue;
            segs.splice(i, 1);
            go = true;
            break;
          }
        }
        const r = cleanRing(cur, 0.08);
        if (r.length > 2) out.push(r);
      }
      return out;
    };
    const inner = stitch("inner");
    polys = stitch("outer").map((o) => [o, ...inner.filter((h) => inside(o, h[0][0], h[0][1]))]);
  }
  polys.forEach((rings, k) => {
    const area = Math.abs(signedArea(rings[0])) - rings.slice(1).reduce((s, h) => s + Math.abs(signedArea(h)), 0);
    if (area < (far ? 25 : 4)) return;
    const item = { far, id: e.id + k * 7, t, rings, area, c: centroid(rings[0]), bb: bounds(rings[0]) };
    // building:part=no marks an outline that is fully described by its parts
    if (t["building:part"] && t["building:part"] !== "no" && !t.building) parts.push(item);
    else outlines.push(item);
  });
}
for (const p of parts) {
  p.owner = outlines
    .filter((o) => p.c[0] >= o.bb[0] && p.c[0] <= o.bb[2] && p.c[1] >= o.bb[1] && p.c[1] <= o.bb[3] && (inside(o.rings[0], ...p.c) || inside(o.rings[0], ...p.rings[0][0])))
    .sort((a, b) => a.area - b.area)[0];
  if (p.owner) (p.owner.parts ??= []).push(p);
}
const named = [];
const volumes = [];
for (const o of outlines) {
  const [h, src] = heightOf(o.t, o.id, o.area);
  if (o.far) {
    stats.context++;
    if (h < 7 && !o.parts) continue;
  } else stats.buildings++;
  const ps = o.parts ?? [];
  const ground0 = ps.filter((p) => minHeightOf(p.t) < 4).reduce((s, p) => s + p.area, 0);
  // Some towers map only their upper setbacks as parts. The outline then becomes the base below them.
  const sorted = [...ps].sort((a, b) => minHeightOf(a.t) - minHeightOf(b.t));
  let covered = 0, baseTop = 0;
  for (const p of sorted) {
    covered += p.area;
    if (covered > o.area * 0.3) {
      baseTop = minHeightOf(p.t);
      break;
    }
  }
  const useParts = ps.length > 0 && (ground0 > o.area * 0.55 || baseTop > 3);
  const needsBase = useParts && ground0 <= o.area * 0.55;
  const tops = ps.map((p) => heightOf(p.t, p.id, p.area)[0]);
  // The full height, antennas included, so the whole building can sink below the ground
  const top = Math.max(useParts ? 0 : h, ...tops);
  if (!o.far) stats[useParts && src === "estimated" ? "measured" : src]++;
  const hero = Math.hypot(...o.c) < 45 && top > 300;
  const b = { seed: hash(o.id, 0), top, detail: o.far ? 0 : 1, c: [o.c[0], o.c[1], hero ? 1 : 0], hero };
  if (o.t.name && top > 90) named.push([o.t.name, Math.round(top), o.c.map(Math.round)]);
  if (useParts) {
    if (needsBase) volumes.push([o.rings, {}, 0, baseTop, b, o.id]);
    for (const p of ps) volumes.push([p.rings, p.t, minHeightOf(p.t), heightOf(p.t, p.id, p.area)[0], b, p.id]);
  } else {
    volumes.push([o.rings, o.t, minHeightOf(o.t), h, b, o.id]);
    for (const p of ps) if (heightOf(p.t, p.id, p.area)[0] > h) volumes.push([p.rings, p.t, h, heightOf(p.t, p.id, p.area)[0], b, p.id]);
  }
}
for (const p of parts.filter((q) => !q.owner)) {
  const [h] = heightOf(p.t, p.id, p.area);
  volumes.push([p.rings, p.t, minHeightOf(p.t), h, { seed: hash(p.id, 0), top: h, detail: p.far ? 0 : 1, c: [...p.c, 0] }, p.id]);
}
for (const [rings, t, y0, y1, b, id] of volumes) {
  if (y1 - y0 < 0.2) continue;
  emitVolume(rings, t, y0, y1, b, id, b.detail > 0);
  collision.push({ r: rings[0].flatMap((p) => p.map((x) => +x.toFixed(1))), y0: +y0.toFixed(1), y1: +y1.toFixed(1) });
}
// ---------------------------------------------------------------- roads
const CLASS = {
  motorway: [3.4, 3], trunk: [3.4, 3], primary: [3.3, 4], secondary: [3.3, 4], tertiary: [3.2, 3], residential: [3.2, 3],
  unclassified: [3.2, 2], living_street: [3, 2], service: [2.8, 1], motorway_link: [3.4, 1], secondary_link: [3.4, 1],
};
const drivable = [...core, ...around.values()].filter(
  (e) => e.type === "way" && e.geometry && e.tags?.highway in CLASS && !["yes", "building_passage"].includes(e.tags.tunnel) && !(num(e.tags.layer) < 0) && e.tags.bridge !== "yes" && e.tags.area !== "yes",
);
const widthOf = (t) => {
  const [lane, def] = CLASS[t.highway];
  const w = num(t.width);
  if (w > 3 && w < 40) return w;
  const parking = ["residential", "tertiary", "unclassified"].includes(t.highway) ? 0 : 1.2;
  return Math.max(4, (num(t.lanes) ?? def) * lane + parking);
};
// Join split ways that carry on in the same direction, so traffic flows down a whole avenue.
const roads = [];
{
  const pool = new Map(drivable.map((e) => [e.id, e]));
  const starts = new Map(), ends = new Map();
  const put = (m, k, e) => (m.has(k) ? m.get(k).push(e) : m.set(k, [e]));
  for (const e of drivable) put(starts, e.nodes[0], e), put(ends, e.nodes.at(-1), e);
  const match = (list, e) => list?.find((o) => pool.has(o.id) && o.tags.name === e.tags.name && o.tags.name && (o.tags.oneway ?? "no") === (e.tags.oneway ?? "no"));
  for (const e of drivable) {
    if (!pool.delete(e.id)) continue;
    const chain = [e];
    for (let n; (n = match(starts.get(chain.at(-1).nodes.at(-1)), e)); ) pool.delete(n.id), chain.push(n);
    for (let n; (n = match(ends.get(chain[0].nodes[0]), e)); ) pool.delete(n.id), chain.unshift(n);
    const nodes = [], pts = [], width = [];
    for (const w of chain)
      w.nodes.forEach((id, i) => {
        if (nodes.at(-1) === id) return;
        nodes.push(id);
        pts.push(project(w.geometry[i]));
        width.push(widthOf(w.tags));
      });
    if (pts.length < 2) continue;
    // one smooth width per street: the median of its pieces
    const w = [...width].sort((a, b) => a - b)[width.length >> 1];
    roads.push({ name: e.tags.name ?? "", cls: e.tags.highway, oneway: ["yes", "1", "true"].includes(e.tags.oneway) ? 1 : e.tags.oneway === "-1" ? -1 : 0, w, lanes: Math.max(1, Math.round((w - 1) / 3.3)), nodes, pts, core: chain.some((c) => coreIds.has(c.id)) });
  }
}
const nodeRoads = new Map();
roads.forEach((r, k) => r.nodes.forEach((id) => (nodeRoads.get(id) ?? nodeRoads.set(id, new Set()).get(id)).add(k)));

const G = { BLOCK: 0, WALK: 1, ROAD: 2, MARK: 3, PARK: 4, WATER: 5 };
const gv = (x, z, kind, across, along, half) => ground.push(x, 0, z, kind, across, along, half);
const ribbon = (r, kind, extra) => {
  const n = r.pts.length, h = r.w / 2 + extra;
  let s = 0, prev;
  for (let i = 0; i < n; i++) {
    const p = r.pts[i], a = r.pts[Math.max(0, i - 1)], c = r.pts[Math.min(n - 1, i + 1)];
    const d1 = [p[0] - a[0], p[1] - a[1]], d2 = [c[0] - p[0], c[1] - p[1]];
    const l1 = Math.hypot(...d1) || 1, l2 = Math.hypot(...d2) || 1;
    if (i) s += l1;
    let tx = (i ? d1[0] / l1 : 0) + (i < n - 1 ? d2[0] / l2 : 0), tz = (i ? d1[1] / l1 : 0) + (i < n - 1 ? d2[1] / l2 : 0);
    const tl = Math.hypot(tx, tz) || 1;
    (tx /= tl), (tz /= tl);
    const ref = i ? [d1[0] / l1, d1[1] / l1] : [d2[0] / l2, d2[1] / l2];
    const m = Math.min(1.8, 1 / Math.max(0.4, tx * ref[0] + tz * ref[1]));
    const L = gv(p[0] + tz * h * m, p[1] - tx * h * m, kind, -h, s, r.w / 2);
    const R = gv(p[0] - tz * h * m, p[1] + tx * h * m, kind, h, s, r.w / 2);
    if (prev) ground.i.push(prev[0], prev[1], L, prev[1], R, L);
    prev = [L, R];
  }
  r.length = s;
};
const polygonFill = (geom, kind) => {
  const r = cleanRing(geom, 0.3);
  if (r.length < 3) return;
  const base = ground.n;
  r.forEach((p) => gv(p[0], p[1], kind, p[0], p[1], 0));
  for (const i of earcut(r.flat())) ground.i.push(base + i);
};
// Painter's order: later triangles draw over earlier ones, so junctions merge cleanly.
{
  const S = 32000, q = [gv(-S, -S, G.BLOCK, 0, 0, 0), gv(S, -S, G.BLOCK, 0, 0, 0), gv(S, S, G.BLOCK, 0, 0, 0), gv(-S, S, G.BLOCK, 0, 0, 0)];
  ground.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  for (const e of core) if (e.type === "way" && e.geometry && /^(park|garden)$/.test(e.tags?.leisure ?? "")) polygonFill(e.geometry, G.PARK);
  const order = [...roads].sort((a, b) => a.w - b.w);
  for (const r of order) if (r.cls !== "service") ribbon(r, G.WALK, r.w > 12 ? 5.5 : 4);
  for (const r of order) ribbon(r, G.ROAD, 0);
}
// Lane lines, stop lines and crosswalks for the streets we fly along.
const quad = (x, z, tx, tz, len, wid, tint) => {
  const a = len / 2, b = wid / 2;
  const v = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => gv(x + tx * p - tz * q, z + tz * p + tx * q, G.MARK, tint, 0, 0));
  ground.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
};
const lamps = [];
const signals = [];
for (const [k, r] of roads.entries()) {
  if (!r.core || ["service", "motorway", "motorway_link"].includes(r.cls)) continue;
  const cum = [0];
  for (let i = 1; i < r.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]));
  const at = (s) => {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l, a = r.pts[i - 1], b = r.pts[i];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const cross = r.nodes
    .map((id, i) => [cum[i], Math.max(0, ...[...nodeRoads.get(id)].filter((j) => j !== k && roads[j].cls !== "service" && roads[j].name !== r.name).map((j) => roads[j].w / 2))])
    .filter((c) => c[1] > 0);
  const free = (s, pad) => cross.every(([c, h]) => Math.abs(s - c) > h + pad);
  for (let s = 3; s < cum.at(-1) - 3; s += 12) {
    if (!free(s, 9)) continue;
    const [x, z, tx, tz] = at(s);
    for (let l = 1; l < r.lanes; l++) {
      const off = -r.w / 2 + 0.6 + (l * (r.w - 1.2)) / r.lanes;
      const center = !r.oneway && l === Math.round(r.lanes / 2);
      quad(x - tz * off, z + tx * off, tx, tz, center ? 12 : 3, 0.14, center ? 0.4 : 1);
    }
  }
  for (const [c, h] of cross) {
    for (const side of [-1, 1]) {
      const s = c + side * (h + 3.2);
      if (s < 2 || s > cum.at(-1) - 2) continue;
      const [x, z, tx, tz] = at(s);
      for (let o = -r.w / 2 + 0.7; o < r.w / 2 - 0.4; o += 1.15) quad(x - tz * o, z + tx * o, tx, tz, 3.1, 0.55, 1);
      if (!r.oneway || side === -r.oneway) {
        const [sx, sz] = at(s + side * 3.2);
        quad(sx, sz, tx, tz, 0.35, r.w - 1, 0.9);
        signals.push([+(x - tz * (r.w / 2 + 0.6)).toFixed(1), +(z + tx * (r.w / 2 + 0.6)).toFixed(1), +(tx * -side).toFixed(2), +(tz * -side).toFixed(2), r.cls === "residential" ? 1 : 0]);
      }
    }
  }
  for (let s = 12, i = 0; s < cum.at(-1); s += 27, i++) {
    if (!free(s, 3)) continue;
    const [x, z, tx, tz] = at(s), side = i % 2 ? 1 : -1, o = (r.w / 2 + 0.9) * side;
    lamps.push([+(x - tz * o).toFixed(1), +(z + tx * o).toFixed(1), +(tz * side).toFixed(3), +(-tx * side).toFixed(3)]);
  }
}

// ---------------------------------------------------------------- street furniture on the flight path
const grid = new Map();
collision.forEach((c) => {
  if (c.y0 > 2) return;
  const r = [];
  for (let i = 0; i < c.r.length; i += 2) r.push([c.r[i], c.r[i + 1]]);
  const [x0, z0, x1, z1] = bounds(r);
  for (let x = Math.floor(x0 / 40); x <= Math.floor(x1 / 40); x++) for (let z = Math.floor(z0 / 40); z <= Math.floor(z1 / 40); z++) {
    const k = `${x},${z}`;
    (grid.get(k) ?? grid.set(k, []).get(k)).push(r);
  }
});
const inBuilding = (x, z) => (grid.get(`${Math.floor(x / 40)},${Math.floor(z / 40)}`) ?? []).some((r) => inside(r, x, z));
const kit = buildStreetKit({ mesh: props, walls: wallList, lamps, signals, line: cfg.streetRun, hash, inBuilding });

// ---------------------------------------------------------------- write
// Group triangles into 450 m tiles, so whatever the camera cannot see is skipped.
const TILE = 450;
const tiled = (m, per) => {
  const o = m.stride;
  const buckets = new Map();
  for (let i = 0; i < m.i.length; i += per) {
    const v = m.i[i] * o, k = `${Math.floor(m.v[v] / TILE)},${Math.floor(m.v[v + 2] / TILE)}`;
    (buckets.get(k) ?? buckets.set(k, []).get(k)).push(i);
  }
  const index = [], tiles = [];
  for (const list of buckets.values()) {
    const start = index.length, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const i of list) for (let k = 0; k < per; k++) {
      const id = m.i[i + k];
      index.push(id);
      for (let a = 0; a < 3; a++) (lo[a] = Math.min(lo[a], m.v[id * o + a])), (hi[a] = Math.max(hi[a], m.v[id * o + a]));
    }
    const c = lo.map((x, a) => (x + hi[a]) / 2);
    tiles.push([start, index.length - start, ...c.map((x) => +x.toFixed(1)), +Math.hypot(...hi.map((x, a) => x - c[a])).toFixed(1)]);
  }
  m.i = index;
  return tiles;
};
mkdirSync(`${root}public/city`, { recursive: true });
const total = stats.buildings + stats.context;
const manifest = { total, meshes: {} };
manifest.roads = roads.map((r) => ({ name: r.name, cls: r.cls, oneway: r.oneway, w: +r.w.toFixed(1), lanes: r.lanes, core: r.core, pts: r.pts.flatMap((p) => p.map((x) => +x.toFixed(2))) }));
for (const [name, m, per] of [["solid", solid, 3], ["edges", edges, 2], ["ground", ground, 0], ["props", props, 3]]) {
  const tiles = per ? tiled(m, per) : [];
  const v = Float32Array.from(m.v), i = Uint32Array.from(m.i);
  writeFileSync(`${root}public/city/${name}.bin`, Buffer.concat([Buffer.from(v.buffer), Buffer.from(i.buffer)]));
  manifest.meshes[name] = { attrs: m.attrs, vertices: m.n, indices: i.length, tiles };
}
writeFileSync(`${root}public/city/city.json`, JSON.stringify(manifest));
writeFileSync(`${root}data/collision.json`, JSON.stringify(collision));
console.log(stats, "total", total);
console.log(Object.entries(manifest.meshes).map(([k, m]) => `${k}: ${m.vertices} vertices, ${m.indices} indices, ${m.tiles.length} tiles`).join("\n"));
console.log("street kit", kit);
console.log(named.sort((a, b) => b[1] - a[1]).slice(0, 8).map((n) => n.join(" ")).join("\n"));
