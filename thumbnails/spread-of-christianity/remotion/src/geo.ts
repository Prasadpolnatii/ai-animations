// Geography for concept D. The projection must match scripts/basemap.py exactly, so the
// vector layers (coastlines, Judaea, routes) sit on the pre-rendered raster.
import { geoDistance, geoInterpolate, geoOrthographic, geoPath, type GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import landTopo from "world-atlas/land-10m.json";
import cfg from "./map-config.json";

export type LonLat = [number, number];
export const MAP = cfg;

export const projection: GeoProjection = (() => {
  const p = geoOrthographic().rotate([-cfg.lon0, -cfg.lat0]).scale(cfg.scale).translate([0, 0]).clipAngle(90);
  const [jx, jy] = p(cfg.jerusalem as LonLat)!;
  return p
    .translate([cfg.jerusalemAt[0] - jx, cfg.jerusalemAt[1] - jy])
    .clipExtent([[-40, -40], [cfg.width + 40, cfg.height + 40]]);
})();

export const project = (c: LonLat): [number, number] => projection(c)!;

const topo = landTopo as unknown as Topology<{ land: GeometryCollection }>;
export const landPath = geoPath(projection)(feature(topo, topo.objects.land)) ?? "";

// Roman Judaea and Galilee around AD 30: an approximate outline of the hill country from
// Galilee to the Negev edge, west of the Jordan and the Dead Sea. Not a modern border.
const JUDAEA: LonLat[] = [
  [35.08, 33.05], [35.35, 33.12], [35.58, 33.12], [35.55, 32.88], [35.57, 32.72],
  [35.56, 32.5], [35.53, 32.2], [35.52, 31.9], [35.5, 31.78], [35.45, 31.6],
  [35.38, 31.3], [35.37, 31.1], [35.2, 31.0], [34.9, 31.05], [34.6, 31.2],
  [34.55, 31.45], [34.75, 31.85], [34.95, 32.4], [34.95, 32.85],
];
// Listed north, east, south, west: clockwise in lon/lat, which d3 reads as the small polygon.
export const judaeaPath = geoPath(projection)({ type: "Polygon", coordinates: [[...JUDAEA, JUDAEA[0]]] }) ?? "";

// Main directions of the first centuries' spread, along real corridors.
export const PLACES = {
  jerusalem: cfg.jerusalem as LonLat,
  damascus: [36.3, 33.5] as LonLat,
  antioch: [36.16, 36.2] as LonLat,
  tarsus: [34.9, 36.92] as LonLat,
  iconium: [32.5, 37.87] as LonLat,
  ephesus: [27.34, 37.94] as LonLat,
  corinth: [22.93, 37.9] as LonLat,
  ionian: [19.6, 37.9] as LonLat,
  rhegium: [15.65, 38.11] as LonLat,
  rome: [12.5, 41.9] as LonLat,
  nicaea: [29.72, 40.43] as LonLat,
  constantinople: [28.98, 41.01] as LonLat,
  gaza: [34.45, 31.5] as LonLat,
  pelusium: [32.57, 31.04] as LonLat,
  alexandria: [29.92, 31.2] as LonLat,
  cyrene: [21.86, 32.82] as LonLat,
  leptis: [14.29, 32.64] as LonLat,
  carthage: [10.32, 36.85] as LonLat,
  edessa: [38.79, 37.16] as LonLat,
  nisibis: [41.22, 37.07] as LonLat,
};
type Place = keyof typeof PLACES;

export type Route = { id: string; via: Place[]; start: number; frames: number; width: number };
export const ROUTES: Route[] = [
  { id: "rome", via: ["jerusalem", "damascus", "antioch", "tarsus", "iconium", "ephesus", "corinth", "ionian", "rhegium", "rome"], start: 34, frames: 96, width: 4.6 },
  { id: "africa", via: ["jerusalem", "gaza", "pelusium", "alexandria", "cyrene", "leptis", "carthage"], start: 44, frames: 96, width: 4 },
  { id: "east", via: ["jerusalem", "damascus", "edessa", "nisibis"], start: 52, frames: 50, width: 3.6 },
  { id: "bosporus", via: ["iconium", "nicaea", "constantinople"], start: 84, frames: 36, width: 3.2 },
];
export const NODES: Place[] = ["antioch", "ephesus", "corinth", "rome", "alexandria", "carthage", "edessa", "constantinople", "damascus"];
export const placeXY = (p: Place) => project(PLACES[p]);

// Great-circle legs, projected, then Chaikin-smoothed so the line flows like a journey.
export function routePath(r: Route): string {
  let pts: [number, number][] = [];
  for (let i = 0; i < r.via.length - 1; i++) {
    const f = geoInterpolate(PLACES[r.via[i]], PLACES[r.via[i + 1]]);
    for (let k = i === 0 ? 0 : 1; k <= 12; k++) pts.push(project(f(k / 12) as LonLat));
  }
  for (let it = 0; it < 3; it++) {
    const out: [number, number][] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return "M" + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L");
}

// Frame at which a route's travelling head reaches each place (legs weighted by length).
export const nodeArrival = (() => {
  const at = new Map<Place, number>();
  for (const r of ROUTES) {
    const legs = r.via.slice(1).map((p, i) => geoDistance(PLACES[r.via[i]], PLACES[p]));
    const total = legs.reduce((a, b) => a + b, 0);
    let acc = 0;
    r.via.forEach((p, i) => {
      if (i > 0) acc += legs[i - 1];
      const f = r.start + (r.frames * acc) / total;
      if (!at.has(p) || at.get(p)! > f) at.set(p, f);
    });
  }
  return at;
})();
