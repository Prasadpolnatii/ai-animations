// Build the historical territories shown on the map. Every drawn border is clipped to the real
// coastline (Natural Earth land, world-atlas: 1:10m near the Levant, 1:50m for the large shapes), so
// nothing spills into the sea, and the lakes traced from our satellite texture are cut out.
//
//   node scripts/build-regions.mjs   -> src/regions.json
//
// All shapes are APPROXIMATE and labelled so on screen. Sources for the outlines:
// - Roman Empire, c. AD 30 (Tiberius): the provinces before Britain (43), Mauretania (40), Thrace
//   (46), Lycia (43) and Dacia (106) were annexed are left out where they lie at the edges
//   (Mauretania, Britain, Dacia, the Bosporan kingdom); client states inside the frontier
//   (Herod Antipas' Galilee, Commagene) are included, as most maps of the period do.
//   Frontier: the Rhine and the Danube; in the east the Euphrates and the Syrian desert.
// - The province of Judea (AD 6-41): Judea, Samaria and Idumea (Josephus, Jewish War 2.8.1).
// - Bithynia and Pontus (Pliny's province, c. 112): from the Bosporus along the Black Sea coast to
//   beyond Amisus.
// - Kush: the Nile valley around Meroë, from the Fifth to the Sixth Cataract (the "Ethiopia" of
//   Acts 8:27).
// - The Roman Empire of Chapter II (AD 64-380): the AD 30 empire plus Britain to Hadrian's Wall (from
//   43; the Wall from 122) and the Mauretanian provinces (from 40). Dacia (106-275) is left out.
// - Greater Armenia, c. 301: from the upper Euphrates to the Kura and the lower Araxes, with Lake Van
//   and Lake Sevan inside (Garsoian, in The Armenian People from Ancient to Modern Times, map of the
//   Arsacid kingdom).
// - Aksum, c. 340: the northern Ethiopian and Eritrean highlands, from Adulis on the Red Sea to the
//   Takazze (the kingdom's core in Ezana's inscriptions; his claims over Kush and Arabia are left out).
import fs from "node:fs";
import { feature } from "topojson-client";
import pc from "polygon-clipping";
import { geoArea } from "d3-geo";

const load = (f) => {
  const land = feature(JSON.parse(fs.readFileSync(`node_modules/world-atlas/${f}`, "utf8")), "land");
  return (land.geometry ?? land.features[0].geometry).coordinates;
};
const LAND10 = load("land-10m.json");
const LAND50 = load("land-50m.json");
const within = (polys, [x0, x1, y0, y1]) => polys.filter((poly) => poly[0].some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1));
const close = (ring) => [...ring, ring[0]];
const clipTo = (land, box) => (ring) => pc.intersection([[close(ring)]], within(land, box));

// ---------- The province of Judea (borders along the Jordan and the shores; see before-he-was-two) ----------
const JORDAN_SAMARIA = [[35.56, 32.42], [35.55, 32.3], [35.53, 32.12]];
const JORDAN_JUDEA = [[35.53, 32.12], [35.55, 31.95], [35.54, 31.85], [35.56, 31.77], [35.47, 31.73], [35.44, 31.62], [35.39, 31.5]];
const DEAD_SEA_IDUMEA = [[35.39, 31.5], [35.4, 31.31], [35.39, 31.1]];
const SEA = 34.3;
const JUDEA = [
  [SEA, 32.75], [34.95, 32.73], [35.08, 32.63], [35.28, 32.49], [35.42, 32.45], ...JORDAN_SAMARIA, ...JORDAN_JUDEA, ...DEAD_SEA_IDUMEA,
  [35.3, 30.95], [34.95, 30.88], [34.62, 31.02], [34.4, 31.3], [SEA, 31.6],
];

// ---------- The Roman Empire, c. AD 30 ----------
// West: Iberia, Gaul to the Rhine, the Alps, the Danube provinces, Italy, the Balkans and Greece
// (the line runs out at sea round the coasts; the land clip draws the real shore). Britain and
// Mauretania stay out.
const ROME_WEST = [
  [-12, 35.6], [-12, 44], [-6, 48.4], [2.0, 50.95], [4.0, 51.7], [4.6, 52.0],
  // the Rhine
  [6.1, 51.85], [6.8, 51.2], [7.0, 50.9], [7.6, 50.35], [8.3, 49.0], [7.6, 47.6], [9.4, 47.62],
  // the Danube
  [12.1, 48.95], [13.4, 48.6], [16.4, 48.25], [18.9, 47.8], [18.9, 46.0], [20.4, 44.85], [22.5, 44.6], [24.0, 43.7],
  [26.0, 43.95], [28.0, 44.1], [29.6, 45.2], [30.2, 45.0],
  // out into the Black Sea and down to the Bosporus
  [30.0, 42.4], [29.2, 41.3], [28.6, 40.9],
  // the Aegean, round Crete, Sicily and Malta, then west past North Africa (left out: Mauretania)
  [26.0, 40.0], [26.0, 37.0], [26.6, 34.6], [23.0, 34.5], [19.0, 35.5], [12.5, 35.4], [11.5, 36.2], [8.2, 37.4], [4.0, 37.6],
  [0.0, 36.8], [-2.0, 36.5], [-5.45, 35.97],
];
// East: Asia Minor, Cyprus, Syria and Judea, to the Euphrates
const ROME_EAST = [
  [26.0, 39.2], [26.0, 40.25], [28.5, 40.5], [29.05, 41.05], [29.4, 41.5], [31.0, 41.55], [33.5, 42.2], [35.0, 42.25], [37.5, 41.35],
  // inland: Pontus, Cappadocia, Commagene to the Euphrates
  [38.4, 40.8], [38.9, 39.4], [38.8, 37.9], [38.1, 36.95], [38.4, 36.0],
  // the Syrian desert edge, east of the Decapolis and the Dead Sea
  [38.6, 35.0], [37.4, 33.4], [36.7, 32.4], [35.85, 31.2], [35.5, 30.5], [34.9, 30.6], [34.3, 31.3],
  // out to sea: round Cyprus and the south coast of Asia Minor, with Rhodes
  [33.9, 31.6], [34.6, 33.6], [33.0, 34.4], [29.5, 35.8], [27.3, 36.2], [26.0, 37.2],
];
// Egypt: the Delta and the Nile valley to Aswan (the First Cataract)
const NILE = [
  [31.25, 30.0], [31.26, 29.6], [31.12, 29.1], [30.88, 28.6], [30.78, 28.1], [30.86, 27.75], [31.0, 27.45], [31.18, 27.18],
  [31.7, 26.55], [32.25, 26.15], [32.72, 26.17], [32.64, 25.69], [32.55, 25.29], [32.87, 24.98], [32.93, 24.47], [32.9, 24.09],
];
const strip = (line, west, east) => [...line.map(([x, y]) => [x - west, y]), ...line.map(([x, y]) => [x + east, y]).reverse()];
const DELTA = [[29.5, 31.7], [33.0, 31.7], [32.62, 30.95], [32.15, 30.55], [31.75, 30.4], [31.38, 30.12], [31.25, 29.95], [31.08, 30.02], [30.6, 30.4], [30.05, 30.8], [29.5, 31.0]];
const circle = ([cx, cy], r, n = 24) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + 0.85 * r * Math.sin((i / n) * 2 * Math.PI)]);
// Cyrenaica: the coastal plateau
const CYRENAICA = [[19.6, 30.3], [19.6, 33.2], [25.2, 33.2], [25.2, 31.3], [23.5, 31.9], [21.5, 32.3], [20.2, 31.6]];
// Africa: northern Tunisia and the Tripolitanian coast
const AFRICA = [[7.4, 37.3], [12.0, 37.6], [11.6, 35.2], [11.5, 34.2], [14.0, 33.1], [15.6, 32.5], [18.6, 31.1], [19.0, 30.2], [15.0, 30.9], [13.0, 31.9], [10.6, 32.9], [9.3, 34.4], [8.2, 35.4], [7.4, 36.2]];

// ---------- Bithynia and Pontus (c. AD 112) ----------
const BITHYNIA = [
  [28.9, 41.35], [29.0, 40.45], [29.6, 40.0], [30.6, 39.8], [31.8, 40.2], [32.8, 40.55], [34.2, 40.95], [35.5, 41.0], [36.5, 40.85], [37.1, 41.2],
  [37.2, 41.8], [35.0, 42.4], [32.0, 42.0], [29.6, 41.6],
];

// ---------- Kush (Meroë) ----------
const KUSH = [[32.1, 19.7], [33.7, 19.6], [34.6, 18.2], [34.7, 16.2], [33.6, 15.4], [32.6, 15.6], [32.3, 17.0], [31.7, 18.4]];

// ---------- Chapter II ----------
// Britain south of Hadrian's Wall (Ireland stays out: the line runs down the Irish Sea)
const BRITAIN = [[-6.6, 49.6], [-5.9, 51.6], [-5.2, 53.4], [-3.6, 54.4], [-3.4, 54.98], [-1.5, 55.05], [0.5, 54.5], [2.4, 52.8], [2.4, 50.6]];
// Mauretania Tingitana and Caesariensis: the coastlands of Morocco and Algeria
const MAURETANIA = [[-7.2, 36.2], [-7.2, 33.9], [-5.2, 33.5], [-3.0, 34.6], [0.0, 34.9], [3.2, 35.3], [5.8, 35.6], [7.4, 36.0], [7.6, 37.4], [-2.0, 36.9]];
const ARMENIA = [[38.7, 39.0], [38.9, 39.9], [39.8, 40.5], [40.6, 40.9], [41.6, 41.3], [42.6, 41.5], [43.5, 41.3], [44.5, 41.25], [45.4, 41.3], [46.2, 41.1], [46.9, 40.6], [47.5, 40.0], [47.7, 39.4], [47.1, 38.9], [46.4, 38.6], [45.6, 38.3], [44.9, 37.9], [44.3, 37.4], [43.4, 37.6], [42.6, 37.9], [41.6, 38.2], [40.6, 38.3], [39.6, 38.5]];
const AKSUM = [[36.5, 13.3], [36.6, 15.4], [37.4, 16.4], [38.4, 17.6], [39.4, 15.9], [40.2, 15.0], [41.2, 13.9], [40.3, 12.7], [39.6, 12.4], [38.4, 12.2], [37.4, 12.6]];

const water = JSON.parse(fs.readFileSync("src/water.json", "utf8"));
const LAKES = Object.values(water.lakes).map((ring) => [ring]);
const BOX_MED = [-15, 42, 20, 56];
const regions = {
  Judea: pc.difference(clipTo(LAND10, [25, 40, 24, 36])(JUDEA), ...LAKES),
  RomanEmpire: pc.difference(
    pc.union(
      clipTo(LAND50, BOX_MED)(ROME_WEST),
      clipTo(LAND50, BOX_MED)(ROME_EAST),
      clipTo(LAND50, BOX_MED)(CYRENAICA),
      clipTo(LAND50, BOX_MED)(AFRICA),
      clipTo(LAND50, BOX_MED)(DELTA),
      pc.union([[close(strip(NILE, 0.3, 0.15))]], [[close(circle([30.78, 29.33], 0.3))]]),
    ),
    ...LAKES,
  ),
  Bithynia: clipTo(LAND50, BOX_MED)(BITHYNIA),
  Armenia: pc.difference(clipTo(LAND50, [36, 50, 35, 44])(ARMENIA), ...LAKES),
  Aksum: clipTo(LAND50, [30, 50, 5, 20])(AKSUM),
  Kush: pc.union([[close(KUSH)]]),
};

// d3-geo wants each ring wound so the polygon is the small side of the sphere (as before-he-was-two)
regions.RomanEmpire4c = pc.difference(
  pc.union(regions.RomanEmpire, clipTo(LAND50, [-12, 3, 49, 56])(BRITAIN), clipTo(LAND50, BOX_MED)(MAURETANIA)),
  ...LAKES,
);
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
