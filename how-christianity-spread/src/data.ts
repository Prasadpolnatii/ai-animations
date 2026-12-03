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
  calcutta: [88.36, 22.57], // Carey landed here, November 1793
  salem: [-70.9, 42.52], // Judson sailed from here, February 1812
  kagoshima: [130.56, 31.6],
  manila: [120.98, 14.6],
  seoul: [126.98, 37.57],
  tenochtitlan: [-99.13, 19.43],
  cajamarca: [-78.5, -7.16],
  roxbury: [-71.09, 42.33], // John Eliot's Massachusett Bible
  tahiti: [-149.57, -17.53],
  bayofislands: [174.1, -35.25], // New Zealand, 1814
  victoriafalls: [25.86, -17.92],
  // Chapters III-VI
  durostorum: [27.27, 44.12], // where the Goths crossed, on the lower Danube
  nicopolis: [25.61, 43.21], // Nicopolis ad Istrum: Ulfilas' Goths settled in Moesia
  uppsala: [17.64, 59.86], // the Codex Argenteus, Uppsala University Library
  bethlehem: [35.2, 31.7],
  ravenna: [12.2, 44.42], // the last western emperor deposed, 476
  britain: [-3.0, 53.4], // Patrick's Britain (the Confessio's village is unknown)
  reims: [4.03, 49.26],
  toledo: [-4.03, 39.86],
  merv: [61.83, 37.66],
  samarkand: [66.96, 39.65],
  birka: [17.54, 59.33],
  medina: [39.61, 24.47],
  aachen: [6.08, 50.78],
  paderborn: [8.75, 51.72], // the Saxon wars
  jelling: [9.42, 55.76],
  gniezno: [17.6, 52.53],
  constantinople: [28.98, 41.01],
  clermont: [3.08, 45.78],
  lisbon: [-9.14, 38.72],
  palos: [-6.89, 37.23],
  canaries: [-15.4, 28.1],
  sansalvador: [-74.5, 24.05], // Columbus' landfall, 1492
  chiapas: [-92.64, 16.74], // Las Casas, bishop of Chiapas
  elmina: [-1.35, 5.08],
  ouidah: [2.09, 6.36],
  bonny: [7.15, 4.43],
  luanda: [13.23, -8.84],
  bahia: [-38.5, -12.97],
  recife: [-34.88, -8.05],
  rio: [-43.2, -22.9],
  jamaica: [-76.8, 17.97],
  havana: [-82.36, 23.13],
  barbados: [-59.6, 13.1],
  cartagena: [-75.51, 10.39],
  charleston: [-79.93, 32.78],
  wittenberg: [12.65, 51.87],
  capetown: [18.42, -33.92],
  goa: [73.83, 15.5],
  malacca: [102.25, 2.19],
  cebu: [123.9, 10.3],
  staugustine: [-81.31, 29.89],
  quebec: [-71.21, 46.81],
  jamestown: [-76.78, 37.21],
  london: [-0.12, 51.5],
  northampton: [-72.63, 42.32], // the Great Awakening in New England
  calabar: [8.33, 4.95],
  rangoon: [96.2, 16.8],
  canton: [113.26, 23.13],
  quelimane: [36.89, -17.88],
  beijing: [116.4, 39.9],
  tirana: [19.82, 41.33],
  moscow: [37.62, 55.75],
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
  rome: "#ff3b30",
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
