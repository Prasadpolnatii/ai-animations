// Story beats for "Before He Was Two: Jesus' first 1,000 km". Sources: Luke 2:1-39, Matthew 2,
// Leviticus 12:8, Luke 22:11. The Gospels give no single timeline: this follows one common
// harmonisation (Luke's birth and Temple, then Matthew's Magi, flight and return). Routes run
// between the towns on the likely roads (the ridge road by Shechem; the coast road to Egypt and
// back), measured on the map. Where the family stayed in Egypt is not stated: the counter stops
// at the Nile Delta (the minimum); the Coptic tradition south to Asyut is drawn dashed and not
// counted. The Magi's home is not stated: three possible routes are drawn dashed.

import regionShapes from "./regions.json";

export type LonLat = [number, number];
export type Place = { name: string; at: LonLat; side?: "left" | "right" };
export type View = { lon: number; lat: number; radius: number }; // radius = globe radius in px

export const P = {
  nazareth: [35.3, 32.7],
  ginae: [35.3, 32.46], // Jenin
  shechem: [35.28, 32.21],
  bethel: [35.22, 31.93],
  jerusalem: [35.23, 31.78],
  bethlehem: [35.2, 31.7],
  herodium: [35.24, 31.67],
  hebron: [35.1, 31.53],
  gaza: [34.46, 31.5],
  raphia: [34.25, 31.28],
  pelusium: [32.57, 31.04],
  bubastis: [31.51, 30.57], // the Nile Delta
  oldCairo: [31.23, 30.01],
  asyut: [30.85, 27.4], // al-Muharraq, the southernmost stop of the Coptic tradition
  giza: [31.13, 29.98],
  ashkelon: [34.57, 31.67],
  joppa: [34.75, 32.05],
  caesarea: [34.89, 32.5],
  megiddo: [35.18, 32.58],
  // the Magi's possible homes and roads (Matthew says only "from the east")
  babylon: [44.42, 32.54],
  susa: [48.25, 32.19], // Persia
  tayma: [38.55, 27.63], // Arabia
  palmyra: [38.27, 34.55],
  damascus: [36.29, 33.51],
  petra: [35.44, 30.33],
} satisfies Record<string, LonLat>;
export type Stop = keyof typeof P;

// The family's journeys, colour-coded: 0 to Bethlehem, 1 the flight to Egypt, 2 home to Nazareth,
// 3 tradition (dashed)
export const JOURNEY_COLORS = ["#ffc93c", "#ff8a6e", "#5ad1ff", "#f3ead2"];
export const JOURNEY_NAMES = ["To Bethlehem", "Flight to Egypt", "Home to Nazareth", "Coptic tradition"];
export const MAGI_COLOR = "#c7a6ff";

// A leg of the route: towns in order. `uncounted` legs are drawn dashed and stay off the counter.
export type Leg = { j: number; stops: Stop[]; drift?: boolean; uncounted?: boolean };
export type Mode = "land" | "sea";
type Step = [LonLat, Mode];
// Every leg here is on foot (or by donkey); towns are the stops, so the walker pauses in each
export const legSteps = (_a: Stop, b: Stop): Step[] => [[P[b] as LonLat, "land"]];

// Ancient regions (approximate) shown instead of modern flags: borders along the Jordan and the
// shores, clipped to the real coastline by scripts/build-regions.mjs (src/regions.json)
export type Region = { name: string; geo: { type: "MultiPolygon"; coordinates: number[][][][] }; label: LonLat; color: string };
const GEO = regionShapes as Record<string, Region["geo"]>;
const region = (name: string, label: LonLat, color: string): Region => ({ name, geo: GEO[name], label, color });
export const REGIONS: Region[] = [
  region("Galilee", [35.45, 32.98], "#7fa37a"),
  region("Samaria", [34.98, 32.52], "#c98f9f"),
  region("Judea", [34.86, 31.72], "#d8b36a"),
  region("Idumea", [35.0, 31.22], "#c9785b"),
  region("Egypt", [30.75, 30.75], "#6f93b8"),
];

// a possible route, drawn dashed; `label`: which side of its pin the name sits (clear of its neighbours)
export type Option = { name: string; stops: Stop[]; mark: string; label?: "left" | "right" };

export type Beat = {
  id: string;
  line: string;
  mark?: string;
  lead?: number;
  kicker: string;
  title: string;
  fact: string;
  view: View;
  shot?: string; // a 3D shot covers this beat (the map is hidden under it)
  age: string; // the AGE tag in the header
  journeyColor?: number;
  route?: Leg[];
  intended?: [Stop, Stop];
  options?: Option[];
  journey?: number;
  places?: Place[];
  regions?: string[]; // regions named on this beat
  dim?: boolean; // the map dims (Herod's order)
  hold?: number;
  // unused here, kept for the shared engine
  lit?: string[];
  pop?: string;
  faded?: string[];
  scar?: { kind: string; mark: string; to?: string };
};

const place = (name: string, stop: Stop, side?: "left" | "right"): Place => ({ name, at: P[stop], side });
const HOLY_LAND: View = { lon: 35.1, lat: 32.15, radius: 9000 };

export const BEATS: Beat[] = [
  {
    id: "every-step",
    line: "b00",
    kicker: "Luke 2 · Matthew 2",
    title: "About 1,000 km",
    fact: "Before His second birthday, measured on our map.",
    view: { lon: 33.3, lat: 30.9, radius: 6200 },
    age: "Not yet born",
    regions: ["Galilee", "Judea", "Egypt"],
  },
  {
    id: "census",
    line: "b01",
    kicker: "Luke 2:1–5",
    title: "The census",
    fact: "Joseph goes to Bethlehem with Mary, nine months pregnant.",
    view: HOLY_LAND,
    shot: "dusk",
    age: "Not yet born",
  },
  {
    id: "road",
    line: "b02",
    lead: 6,
    kicker: "Luke 2:4",
    title: "112 km on foot",
    fact: "Through the hills of Samaria and Judea: probably four or five days.",
    view: { lon: 35.2, lat: 32.15, radius: 13000 },
    age: "Not yet born",
    journeyColor: 0,
    route: [{ j: 0, stops: ["nazareth", "ginae", "shechem", "bethel", "jerusalem", "bethlehem"] }],
    journey: 120,
    places: [place("Nazareth", "nazareth", "left"), place("Bethlehem", "bethlehem", "left")],
    regions: ["Galilee", "Samaria", "Judea"],
  },
  {
    id: "guest-room",
    line: "b03",
    kicker: "Luke 2:7 · 22:11",
    title: "Not an inn",
    fact: "Luke's word, katalyma, is the guest room of the Last Supper.",
    view: HOLY_LAND,
    shot: "house",
    age: "Newborn",
  },
  {
    id: "shepherds",
    line: "b04",
    kicker: "Luke 2:8–14",
    title: "Shepherds at night",
    fact: "In the fields outside Bethlehem.",
    view: HOLY_LAND,
    shot: "shepherds",
    age: "Newborn",
  },
  {
    id: "temple",
    line: "b05",
    lead: 6,
    kicker: "Luke 2:22–24 · Leviticus 12:8",
    title: "Two birds",
    fact: "The offering of families too poor to bring a lamb.",
    view: { lon: 35.215, lat: 31.74, radius: 20000 },
    age: "40 days",
    journeyColor: 0,
    route: [{ j: 0, stops: ["bethlehem", "jerusalem", "bethlehem"] }],
    journey: 70,
    places: [place("Jerusalem", "jerusalem", "right"), place("Bethlehem", "bethlehem", "left")],
    shot: "temple",
  },
  {
    id: "magi",
    line: "b06",
    kicker: "Matthew 2:1–2, 11",
    title: "Three gifts",
    fact: "Magi from the east. The Bible never says there were three of them.",
    view: HOLY_LAND,
    shot: "caravan",
    age: "Under 2",
  },
  {
    id: "from-where",
    line: "b07",
    lead: 4,
    kicker: "Matthew 2:1",
    title: "From where?",
    fact: "“From the east.” The text doesn't say where.",
    view: { lon: 41.6, lat: 31.2, radius: 1750 },
    age: "Under 2",
    options: [
      { name: "Babylon?", stops: ["babylon", "palmyra", "damascus", "jerusalem"], mark: "babylon", label: "left" },
      { name: "Persia?", stops: ["susa", "babylon", "palmyra", "damascus", "jerusalem"], mark: "persia", label: "right" },
      { name: "Arabia?", stops: ["tayma", "petra", "jerusalem"], mark: "arabia" },
    ],
  },
  {
    id: "herodium",
    line: "b08",
    kicker: "Matthew 2:3–8",
    title: "Herod, 5 km away",
    fact: "His fortress palace, the Herodium, overlooked Bethlehem.",
    view: HOLY_LAND,
    shot: "herodium",
    age: "Under 2",
  },
  {
    id: "gifts",
    line: "b09",
    kicker: "Matthew 2:11–12",
    title: "A house, not a stable",
    fact: "Gold, frankincense and myrrh. Then home another way.",
    view: HOLY_LAND,
    shot: "gifts",
    age: "Under 2",
  },
  {
    id: "herod",
    line: "b10",
    lead: 4,
    kicker: "Matthew 2:13–16",
    title: "Two and under",
    fact: "Herod's order is why we say: before He was two.",
    view: { lon: 35.2, lat: 31.72, radius: 16000 },
    age: "Under 2",
    dim: true,
    places: [place("Bethlehem", "bethlehem", "left")],
    shot: "order",
  },
  {
    id: "flight",
    line: "b11",
    kicker: "Matthew 2:14",
    title: "They left that night",
    fact: "A carpenter, a young mother and a little child.",
    view: HOLY_LAND,
    shot: "flight",
    age: "Under 2",
  },
  {
    id: "egypt",
    line: "b12",
    lead: 10,
    kicker: "Matthew 2:14–15",
    title: "Into Egypt",
    fact: "Down the coast road, across the desert, to the Nile Delta.",
    view: { lon: 33.3, lat: 31.05, radius: 9500 },
    age: "Under 2",
    journeyColor: 1,
    route: [{ j: 1, stops: ["bethlehem", "hebron", "gaza", "raphia", "pelusium", "bubastis"] }],
    journey: 110,
    places: [place("Gaza", "gaza"), place("Nile Delta", "bubastis", "left")],
    regions: ["Egypt"],
  },
  {
    id: "pyramids",
    line: "b13",
    kicker: "Matthew 2:15",
    title: "Already 2,500 years old",
    fact: "The pyramids of Giza, built about 2560 BC.",
    view: { lon: 31.2, lat: 30.0, radius: 12000 },
    shot: "pyramids",
    age: "Under 2",
  },
  {
    id: "tradition",
    line: "b14",
    lead: 4,
    kicker: "Tradition · not in the Bible",
    title: "As far as Asyut?",
    fact: "Coptic tradition: about 1,700 km in all. Shown dashed.",
    view: { lon: 31.2, lat: 29.0, radius: 9000 },
    age: "Under 2",
    journeyColor: 3,
    route: [{ j: 3, stops: ["bubastis", "oldCairo", "asyut"], drift: true, uncounted: true }],
    journey: 90,
    places: [place("Old Cairo", "oldCairo", "left"), place("Asyut", "asyut", "left")],
  },
  {
    id: "home",
    line: "b15",
    lead: 10,
    kicker: "Matthew 2:19–23",
    title: "Home to Nazareth",
    fact: "Past Judea, where Herod's son Archelaus ruled, to Galilee.",
    view: { lon: 33.4, lat: 31.65, radius: 9000 },
    age: "Under 2",
    journeyColor: 2,
    route: [{ j: 2, stops: ["bubastis", "pelusium", "raphia", "gaza", "ashkelon", "joppa", "caesarea", "megiddo", "nazareth"] }],
    // the line runs up Judea's coast as "passed by Judea" is said and reaches Nazareth on "Nazareth"
    journey: 236,
    places: [place("Nazareth", "nazareth", "right")],
    regions: ["Judea", "Galilee"],
  },
];
