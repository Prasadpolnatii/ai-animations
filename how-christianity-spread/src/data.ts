// Places, territories and colours for "To the Ends of the Earth: How Christianity Spread Across the
// World". Every on-screen claim is SCRIPTURE or HISTORY; the sources are in SCRIPT.md, scene by scene.
// Territories are approximate (scripts/build-regions.mjs says how each was drawn).

import regionShapes from "./regions.json";

export type LonLat = [number, number];
export type View = { lon: number; lat: number; radius: number }; // radius = globe radius in px
export type Mode = "land" | "sea";

export const P = {
  jerusalem: [35.23, 31.78],
  sebaste: [35.19, 32.28], // the city of Samaria (Acts 8:5)
  gaza: [34.46, 31.5],
  meroe: [33.75, 16.94], // the royal city of Kush
  antioch: [36.16, 36.2],
  rome: [12.48, 41.89],
  // the cold open's four mysteries
  ireland: [-7.7, 53.4],
  xian: [108.94, 34.34], // Chang'an
  kongo: [14.24, -6.27], // Mbanza Kongo
  // the peoples of Acts 2:9-11, placed in their homelands
  parthia: [54.0, 36.5],
  media: [48.5, 35.3],
  elam: [48.25, 32.19], // Susa
  mesopotamia: [44.4, 33.3],
  cappadocia: [35.0, 38.7],
  pontus: [36.8, 40.8],
  asia: [27.6, 38.4],
  phrygia: [30.6, 38.9],
  pamphylia: [31.0, 37.0],
  egypt: [31.2, 30.0],
  libya: [21.86, 32.82], // Cyrene
  crete: [24.9, 35.2],
  arabia: [36.0, 29.6], // Nabataean Arabia
  // Bithynia and Pontus (Pliny, c. 112)
  // Chapter II
  carthage: [10.32, 36.85],
  dura: [40.73, 34.75], // Dura-Europos, on the Euphrates
  vagharshapat: [44.29, 40.16], // the Armenian royal city
  milvian: [12.467, 41.936], // the Milvian Bridge, north of Rome
  milan: [9.19, 45.46],
  aksum: [38.72, 14.13],
  thessalonica: [22.94, 40.64], // where the edict of 380 was issued
  cordoba: [-4.78, 37.88], // Hosius of Córdoba, at Nicaea
  ctesiphon: [44.58, 33.09], // Seleucia-Ctesiphon: "Persia"
  nicomedia: [29.92, 40.77],
  nicaea: [29.72, 40.43],
  prusa: [29.06, 40.18],
  claudiopolis: [31.6, 40.74],
  amastris: [32.38, 41.75],
  sinope: [35.15, 42.03],
  amisus: [36.33, 41.29],
  // the cold open's burst: where the film's journey goes (each is a place the film visits)
  canterbury: [1.08, 51.28],
  iceland: [-21.13, 64.26], // Thingvellir, the Althing
  kyiv: [30.52, 50.45],
  serampore: [88.34, 22.75],
  kagoshima: [130.56, 31.6],
  manila: [120.98, 14.6],
  seoul: [126.98, 37.57],
  tenochtitlan: [-99.13, 19.43],
  cajamarca: [-78.5, -7.16],
  roxbury: [-71.09, 42.33], // John Eliot's Massachusett Bible
  tahiti: [-149.57, -17.53],
  bayofislands: [174.1, -35.25], // New Zealand, 1814
  victoriafalls: [25.86, -17.92],
} satisfies Record<string, LonLat>;
export type Stop = keyof typeof P;
export const at = (s: Stop) => P[s] as LonLat;

// The film's colour code (BLUEPRINT.md section 5)
export const C = {
  gold: "#ffc93c",
  latin: "#ffc93c",
  orthodox: "#c7a6ff",
  churchOfEast: "#ff8a6e",
  oriental: "#f3ead2",
  protestant: "#5ad1ff",
  islam: "#7fae8a",
  rome: "#d0503f",
  communist: "#9aa0a8",
  scripture: "#ffc93c",
  history: "#f3ead2",
  navy: "#0b1026",
  ink: "#0b0d17",
};

// Paul's journeys (from the Paul film): conversion years, three journeys, the voyage to Rome
export const PAUL_COLORS = ["#f3ead2", "#ffc93c", "#5ad1ff", "#ff8a6e", "#c7a6ff"];

export type Region = { name: string; geo: { type: "MultiPolygon"; coordinates: number[][][][] } };
const GEO = regionShapes as Record<string, Region["geo"]>;
export const REGION = (name: string): Region => {
  if (!GEO[name]) throw new Error(`region ${name} is not in src/regions.json (run node scripts/build-regions.mjs)`);
  return { name, geo: GEO[name] };
};
