// Build the ancient regions shown on the map: each drawn border is clipped to the real coastline
// (Natural Earth 10 m land, world-atlas), so nothing spills into the sea.
//
//   node scripts/build-regions.mjs   -> src/regions.json, src/shores.json
//
// (Run scripts/build-water.py first: the lakes traced from our satellite texture are cut out of
// the regions, and go with the Mediterranean coast and the Jordan into the shoreline glow.)
//
// The borders are approximate (Herod's kingdom, about 4 BC; Josephus, Jewish War 3.3), drawn along
// real features where there are some: the Jordan, the west shore of the Sea of Galilee and the
// Dead Sea. Galilee stops short of the coast (the plain of Ptolemais was not Galilee); Hebron is in
// Idumea, whose border ran just north of it at Beth-zur. "Egypt" is the land where people lived:
// the Nile Delta and the valley south past Asyut (cultivated land is mostly on the west bank there).
import fs from "node:fs";
import { feature } from "topojson-client";
import pc from "polygon-clipping";
import { geoArea } from "d3-geo";

const land = feature(JSON.parse(fs.readFileSync("node_modules/world-atlas/land-10m.json", "utf8")), "land");
// only the land near the map (keeps clipping fast)
const landGeom = land.geometry ?? land.features[0].geometry;
const near = landGeom.coordinates.filter((poly) => poly[0].some(([x, y]) => x > 25 && x < 40 && y > 24 && y < 36));

// The Jordan (west bank) and the shores, north to south
const JORDAN_GALILEE = [[35.62, 33.12], [35.62, 33.0], [35.6, 32.92], [35.55, 32.88], [35.53, 32.8], [35.56, 32.72], [35.57, 32.64]];
const JORDAN_SAMARIA = [[35.56, 32.42], [35.55, 32.3], [35.53, 32.12]];
const JORDAN_JUDEA = [[35.53, 32.12], [35.55, 31.95], [35.54, 31.85], [35.56, 31.77], [35.47, 31.73], [35.44, 31.62], [35.39, 31.5]];
const DEAD_SEA_IDUMEA = [[35.39, 31.5], [35.4, 31.31], [35.39, 31.1]];

const SEA = 34.3; // west of every coast here: a vertex out at sea, cut back to the coastline

const RAW = {
  Galilee: [[35.05, 32.7], [35.16, 32.82], [35.2, 32.96], [35.22, 33.1], [35.32, 33.15], [35.45, 33.15], ...JORDAN_GALILEE, [35.45, 32.6], [35.3, 32.52], [35.18, 32.58]],
  Samaria: [[SEA, 32.75], [34.95, 32.73], [35.08, 32.63], [35.28, 32.49], [35.42, 32.45], ...JORDAN_SAMARIA, [35.33, 32.13], [35.1, 32.08], [34.93, 32.1], [SEA, 32.12]],
  Judea: [[SEA, 32.12], [34.93, 32.1], [35.1, 32.08], [35.33, 32.13], ...JORDAN_JUDEA, [35.1, 31.58], [34.9, 31.62], [34.62, 31.7], [SEA, 31.72]],
  Idumea: [[34.62, 31.7], [34.9, 31.62], [35.1, 31.58], ...DEAD_SEA_IDUMEA, [35.3, 30.95], [34.95, 30.88], [34.62, 31.02], [34.56, 31.35], [34.6, 31.55]],
};

// Egypt: the Delta, the valley (a strip along the Nile, wider on the west bank) and the Fayum
const DELTA = [[29.75, 31.7], [32.75, 31.7], [32.62, 30.95], [32.15, 30.55], [31.75, 30.4], [31.38, 30.12], [31.25, 29.95], [31.08, 30.02], [30.6, 30.4], [30.05, 30.8], [29.75, 31.0]];
const NILE = [[31.25, 30.0], [31.26, 29.6], [31.12, 29.1], [30.88, 28.6], [30.78, 28.1], [30.86, 27.75], [31.0, 27.45], [31.18, 27.18], [31.3, 26.95]];
const strip = (line, west, east) => {
  const left = line.map(([x, y]) => [x - west, y]);
  const right = line.map(([x, y]) => [x + east, y]).reverse();
  return [...left, ...right];
};
const circle = ([cx, cy], r, n = 24) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + 0.85 * r * Math.sin((i / n) * 2 * Math.PI)]);

const close = (ring) => [...ring, ring[0]];
const clip = (multi) => pc.intersection(multi, near);

const water = JSON.parse(fs.readFileSync("src/water.json", "utf8"));
const LAKES = Object.values(water.lakes).map((ring) => [ring]);
const regions = {};
for (const [name, ring] of Object.entries(RAW)) regions[name] = pc.difference(clip([[close(ring)]]), ...LAKES);
regions.Egypt = clip(pc.union([[close(DELTA)]], [[close(strip(NILE, 0.24, 0.09))]], [[close(circle([30.78, 29.33], 0.28))]]));

// d3-geo wants each ring wound so the polygon is the small side of the sphere
const out = {};
for (const [name, mp] of Object.entries(regions)) {
  const fixed = mp.map((poly) => {
    let p = poly;
    if (geoArea({ type: "Polygon", coordinates: p }) > 2 * Math.PI) p = p.map((r) => [...r].reverse());
    return p.map((r) => r.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]));
  });
  out[name] = { type: "MultiPolygon", coordinates: fixed };
  console.log(name, fixed.length, "parts", fixed.reduce((n, p) => n + p[0].length, 0), "points");
}
fs.writeFileSync("src/regions.json", JSON.stringify(out));

// The Mediterranean shore from the Nile Delta to Lebanon (the Red Sea gulfs and Cyprus left out),
// as lines: the runs of each coastline ring inside the box
const BOX = { lon0: 29.4, lon1: 36.4, lat0: 30.85, lat1: 34.3 };
const inBox = ([x, y]) => x > BOX.lon0 && x < BOX.lon1 && y > BOX.lat0 && y < BOX.lat1;
const coast = [];
for (const poly of near)
  for (const ring of poly) {
    let run = [];
    for (const p of ring) {
      if (inBox(p)) run.push(p);
      else {
        if (run.length > 1) coast.push(run);
        run = [];
      }
    }
    if (run.length > 1) coast.push(run);
  }
const round = (l) => l.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]);
fs.writeFileSync(
  "src/shores.json",
  JSON.stringify({
    coast: { type: "MultiLineString", coordinates: coast.map(round) },
    lakes: { type: "MultiLineString", coordinates: Object.values(water.lakes) },
    jordan: { type: "LineString", coordinates: water.jordan },
  }),
);
console.log("coast", coast.length, "runs", coast.reduce((n, r) => n + r.length, 0), "points");
