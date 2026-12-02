// What happens on the map, scene by scene (scene numbers = SCRIPT.md / BLUEPRINT.md). Every event is
// timed to a spoken word (cue(line, word)), so the picture follows the takes' own pace.
import { geoBounds, geoContains, geoDistance } from "d3-geo";
import paulRoute from "./paul-route.json";
import { C, LonLat, Mode, PAUL_COLORS, REGION, Stop, View, at } from "./data";
import { FPS, cue, lineEnd, lineStart, setCameraKeys, CamKey, TOTAL_FRAMES } from "./timeline";
import { TiltWindow, setTiltWindows } from "./tilt";

export type Tag = "SCRIPTURE" | "HISTORY" | "ARCHAEOLOGY";
export type IconName = "cross" | "water" | "letter" | "scroll" | "chain" | "flame";

export type Overlay = { region: string; color: string; from: number; to: number; fill?: number; label?: string; labels?: { at: LonLat; from: number; to: number }[] };
export type Lift = { region: string; from: number; to: number; color: string; strength?: number; warm?: boolean; label?: string; labelAt?: LonLat };
export type Pt = [number, number, Mode];
export type Route = { id: string; pts: Pt[]; color: string; from: number; dur: number; to: number; style?: "solid" | "approx"; width?: number };
export type Pin = { name: string; at: LonLat; from: number; to: number };
export type Dot = { at: LonLat; from: number; to: number; size?: number };
export type Pulse = { at: LonLat; from: number; color: string; rings?: number };
export type Arc = { a: LonLat; b: LonLat; from: number; to: number; color: string };
export type Caption = { from: number; to: number; tags: Tag[]; title: string; source: string; icon?: IconName };
export type Hero = { id: "pentecost" | "paul"; from: number; to: number; tags: Tag[]; title: string; source: string };
export type YearKey = { f: number; value: number; label: string; roll?: boolean };
export type Glow = { from: number; to: number; fadeIn: number; fadeOut: number };
export type Pill = { from: number; to: number; text: string; sub?: string; at: LonLat };
export type Sfx = { file: string; f: number; volume: number };
// A cinematic shot (SHOTS.md): a Veo clip (public/footage, muted, cropped 1.07x to remove the Veo mark)
// or one of our 3D renders, over the map. srcStart: seconds into the source; rate: playback speed.
export type Clip = { id: string; file: string; from: number; to: number; srcStart: number; rate?: number; zoom?: number };

const s = (sec: number) => Math.round(sec * FPS);
const toPts = (stops: (Stop | LonLat)[], mode: Mode = "land"): Pt[] =>
  stops.map((x) => {
    const p = typeof x === "string" ? at(x) : x;
    return [p[0], p[1], mode];
  });

// ---------- Views ----------
const SPACE: View = { lon: 18, lat: 24, radius: 300 };
const SPACE_TURNED: View = { lon: 28, lat: 27, radius: 315 };
// the four mysteries of the cold open, each a quick whip of the globe
const TEASE = (p: LonLat): View => ({ lon: p[0], lat: p[1], radius: 950 });
const LEVANT_WIDE: View = { lon: 35.0, lat: 31.9, radius: 2600 };
const LEVANT_QUOTE: View = { lon: 34.6, lat: 32.4, radius: 4200 };
const JERUSALEM: View = { lon: 35.1, lat: 31.85, radius: 13000 };
const PENTECOST: View = { lon: 33.2, lat: 35.0, radius: 1500 };
const WIDENS: View = { lon: 34.4, lat: 26.6, radius: 1650 };
const MEDITERRANEAN: View = { lon: 24.2, lat: 37.0, radius: 2300 };
const BITHYNIA: View = { lon: 32.4, lat: 40.9, radius: 6400 };

// ---------- Cold open + I · Jerusalem ----------
const S2 = lineStart("S2");
const S3 = lineStart("S3");
const S5 = lineStart("S5");
const S6 = lineStart("S6");
const S7 = lineStart("S7");

const cams: CamKey[] = [
  // the opening: a small, far Earth turning; it pushes in onto Jerusalem as "one city" is spoken,
  // then pulls back to the whole world for "Today, 2.3 billion"
  { f: 0, v: { lon: -8, lat: 14, radius: 205 } },
  { f: cue("S1", "one", 1, 0.4), v: { lon: 35.2, lat: 31.8, radius: 540 } },
  { f: cue("S1", "impossible", 1, 1.2), v: { lon: 34.6, lat: 31.2, radius: 600 } },
  { f: cue("S1", "today", 1, 0.4), v: SPACE },
  { f: cue("S2", "world", 1, 0.2), v: { ...SPACE, lon: 23 } },
  { f: cue("S2", "former", 1, -0.6), v: SPACE_TURNED },
  { f: cue("S2", "former", 1, 0.3), v: TEASE(at("ireland")) },
  { f: cue("S2", "emperor", 1, 0.1), v: TEASE(at("rome")) },
  { f: cue("S2", "stone", 1, 0.2), v: TEASE(at("xian")) },
  { f: cue("S2", "king", 1, 0.2), v: TEASE(at("kongo")) },
  { f: cue("S2", "sentence", 1, 0.2), v: { lon: 30, lat: 20, radius: 600 } },
  // the dive onto Jerusalem as it is named
  { f: cue("S2", "jerusalem", 1, 0.3), v: LEVANT_WIDE },
  { f: cue("S2", "you"), v: LEVANT_QUOTE },
  { f: lineEnd("S2") + s(0.6), v: LEVANT_QUOTE },
  // down into Jerusalem through the chapter card
  { f: S3 + s(0.4), v: JERUSALEM },
  { f: lineEnd("S3") - s(0.6), v: { ...JERUSALEM, lon: 35.13, radius: 14500 } },
  { f: cue("S4", "acts"), v: PENTECOST },
  { f: lineEnd("S4"), v: { ...PENTECOST, lon: 33.6 } },
  { f: cue("S5", "samaria", 1, -0.8), v: WIDENS },
  { f: lineEnd("S5"), v: { ...WIDENS, lat: 27.4 } },
  { f: cue("S6", "saul", 1, -0.3), v: MEDITERRANEAN },
  { f: S7 - s(0.4), v: { ...MEDITERRANEAN, lon: 23.6, radius: 2200 } },
  { f: cue("S7", "governor"), v: BITHYNIA },
  { f: lineEnd("S7") + s(0.5), v: { ...BITHYNIA, lon: 32.9, radius: 6900 } },
  { f: TOTAL_FRAMES, v: { ...BITHYNIA, lon: 32.9, radius: 6900 } },
];

const tilts: TiltWindow[] = [
  { from: S3 - s(0.6), to: lineEnd("S3") - s(1.2), yaw: [-6, 5], zoom: [1.12, 1.16] },
  { from: cue("S7", "governor"), to: lineEnd("S7") + s(1.0), yaw: [5, -4], zoom: [1.08, 1.12] },
];

// S1: every country, lit faint gold ("in almost every country"); it drains as the years run back
export const GLOWS: Glow[] = [{ from: cue("S1", "today", 1, -0.3), to: cue("S2", "former", 1, 0.2), fadeIn: s(1.2), fadeOut: s(0.8) }];

export const OVERLAYS: Overlay[] = [
  {
    region: "RomanEmpire",
    color: C.rome,
    from: S3 - s(0.8),
    to: lineEnd("S14"),
    fill: 0.2,
    label: "ROMAN EMPIRE · c. AD 30 · APPROXIMATE",
    // the label shows where the empire is the subject, never over a pin or a route
    labels: [
      { at: [36.9, 32.55], from: cue("S3", "roman", 1, -0.3), to: lineEnd("S3") },
      { at: [17.5, 38.2], from: cue("S4", "acts", 1, 0.4), to: cue("S4", "parthia", 1, -0.2) },
    ],
  },
];

export const LIFTS: Lift[] = [
  { region: "Judea", color: "#d8b36a", from: cue("S3", "crucified", 1, -0.3), to: lineEnd("S3") + s(0.2), label: "JUDEA", labelAt: [34.95, 31.55] },
  { region: "Kush", color: "#c98f5b", from: cue("S5", "cush", 1, -0.2), to: lineEnd("S5"), strength: 0.8, label: "KUSH", labelAt: [33.4, 14.7] },
  { region: "Bithynia", color: "#8fb3a8", from: cue("S7", "governor", 1, 0.3), to: lineEnd("S7") + s(0.8), label: "BITHYNIA AND PONTUS", labelAt: [32.2, 40.35] },
];

// Paul's journeys, from the Paul film (src/paul-route.json): drawn leg by leg, at an even pace in km
// The route starts with the line (Jerusalem to Damascus under "had once hunted it") and reaches
// Rome as "Rome" is said; the measured total follows.
const PAUL_FROM = S6 + s(0.4);
const PAUL_TO = cue("S6", "rome", 1, 0.5);
const paulLegs = (paulRoute as { j: number; drift: boolean; pts: [number, number, Mode][] }[]).map((l) => ({
  ...l,
  km: l.pts.slice(1).reduce((sum, p, k) => sum + geoDistance([l.pts[k][0], l.pts[k][1]], [p[0], p[1]]) * 6371, 0),
}));
const PAUL_KM = paulLegs.reduce((sum, l) => sum + l.km, 0);
let paulAt = PAUL_FROM;

// The road home of the Kushite official: Acts gives no route; drawn faint and dashed, down the Nile
const NILE_TO_MEROE: LonLat[] = [
  [34.46, 31.5], [32.57, 31.04], [31.25, 30.0], [31.12, 29.1], [30.78, 28.1], [31.18, 27.18], [32.72, 26.17], [32.9, 24.09],
  [31.35, 21.8], [30.47, 19.17], [31.6, 18.1], [33.32, 19.53], [33.99, 18.02], [33.75, 16.94],
];
// Jerusalem to Antioch by the coast road (as in the Paul film)
const COAST_TO_ANTIOCH: LonLat[] = [
  [35.23, 31.78], [35.28, 32.21], [35.07, 32.92], [35.2, 33.27], [35.37, 33.56], [35.5, 33.9], [35.84, 34.44], [35.78, 35.52], [36.16, 36.2],
];

export const ROUTES: Route[] = [
  { id: "samaria", pts: toPts(["jerusalem", "sebaste"]), color: C.gold, from: cue("S5", "samaria"), dur: s(0.8), to: lineEnd("S5") + s(0.5) },
  { id: "gaza", pts: toPts(["jerusalem", "gaza"]), color: C.gold, from: cue("S5", "desert"), dur: s(0.8), to: lineEnd("S5") + s(0.5) },
  { id: "kush", pts: toPts(NILE_TO_MEROE), color: C.oriental, from: cue("S5", "cush", 1, -0.4), dur: s(1.8), to: lineEnd("S5") + s(0.5), style: "approx" },
  { id: "antioch", pts: toPts(COAST_TO_ANTIOCH), color: C.gold, from: cue("S5", "antioch", 1, -0.3), dur: s(1.0), to: lineEnd("S5") + s(0.5) },
  ...paulLegs.map((l, i) => {
    const dur = Math.max(4, Math.round(((PAUL_TO - PAUL_FROM) * l.km) / PAUL_KM));
    const r: Route = { id: `paul-${i}`, pts: l.pts, color: PAUL_COLORS[l.j], from: paulAt, dur, to: S7 + s(0.8), style: l.drift ? "approx" : "solid" };
    paulAt += dur;
    return r;
  }),
];

// The peoples of Acts 2: a thin arc from each homeland to Jerusalem as its name is spoken
const ACTS2: [string, Stop][] = [
  ["parthia", "parthia"],
  ["media", "media"],
  ["mesopotamia", "mesopotamia"],
  ["egypt", "egypt"],
  ["libya", "libya"],
  ["arabia", "arabia"],
  ["rome", "rome"],
];
const PEOPLE: Record<Stop, string> = { parthia: "PARTHIA", media: "MEDIA", elam: "ELAM", mesopotamia: "MESOPOTAMIA", egypt: "EGYPT", libya: "LIBYA", arabia: "ARABIA", rome: "ROME" } as Record<Stop, string>;
export const ARCS: Arc[] = ACTS2.map(([word, stop]) => ({ a: at(stop), b: at("jerusalem"), from: cue("S4", word, 1, -0.1), to: lineEnd("S4") + s(0.3), color: C.gold }));

export const PINS: Pin[] = [
  // the cold open's four mysteries
  { name: "IRELAND", at: at("ireland"), from: cue("S2", "former", 1, 0.2), to: cue("S2", "emperor", 1, -0.1) },
  { name: "ROME", at: at("rome"), from: cue("S2", "emperor", 1, 0.0), to: cue("S2", "stone", 1, -0.1) },
  { name: "XI'AN", at: at("xian"), from: cue("S2", "stone", 1, 0.1), to: cue("S2", "king", 1, -0.1) },
  { name: "KONGO", at: at("kongo"), from: cue("S2", "king", 1, 0.1), to: cue("S2", "and", 1, 0.2) },
  { name: "JERUSALEM", at: at("jerusalem"), from: cue("S2", "jerusalem", 1, -0.2), to: cue("S2", "you", 1, -0.3) },
  { name: "JERUSALEM", at: at("jerusalem"), from: S3 + s(0.5), to: lineEnd("S3") },
  ...ACTS2.map(([word, stop]) => ({ name: PEOPLE[stop], at: at(stop), from: cue("S4", word, 1, -0.1), to: lineEnd("S4") })),
  { name: "SAMARIA", at: at("sebaste"), from: cue("S5", "samaria"), to: lineEnd("S5") },
  { name: "GAZA", at: at("gaza"), from: cue("S5", "gaza"), to: lineEnd("S5") },
  { name: "MEROË", at: at("meroe"), from: cue("S5", "cush", 1, 0.5), to: lineEnd("S5") },
  { name: "ANTIOCH", at: at("antioch"), from: cue("S5", "antioch", 1, 0.4), to: lineEnd("S5") },
  { name: "TARSUS", at: [34.89, 36.92], from: cue("S6", "saul"), to: cue("S6", "rome", 1, -0.3) },
  { name: "ROME", at: at("rome"), from: cue("S6", "rome"), to: S7 },
  { name: "NICOMEDIA", at: at("nicomedia"), from: cue("S7", "wrote", 1, -0.2), to: lineEnd("S7") + s(0.4) },
];

export const PULSES: Pulse[] = [
  { at: at("jerusalem"), from: cue("S1", "one"), color: C.gold, rings: 2 },
  { at: at("ireland"), from: cue("S2", "former", 1, 0.3), color: C.gold, rings: 1 },
  { at: at("rome"), from: cue("S2", "emperor", 1, 0.1), color: C.gold, rings: 1 },
  { at: at("xian"), from: cue("S2", "stone", 1, 0.2), color: C.gold, rings: 1 },
  { at: at("kongo"), from: cue("S2", "king", 1, 0.2), color: C.gold, rings: 1 },
  { at: at("jerusalem"), from: cue("S2", "jerusalem"), color: C.gold, rings: 1 },
  { at: at("jerusalem"), from: cue("S4", "pentecost"), color: C.gold, rings: 3 },
];

// S7: Pliny's Christians, in the towns, then the villages, then out on the farms (scattered points
// inside the province; the pattern is illustrative, the claim is Pliny's)
const rng = (seed: number) => {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
};
const scatter = (region: string, n: number, seed: number): LonLat[] => {
  const f = { type: "Feature" as const, properties: {}, geometry: REGION(region).geo };
  const [[x0, y0], [x1, y1]] = geoBounds(f);
  const r = rng(seed);
  const out: LonLat[] = [];
  for (let k = 0; out.length < n && k < n * 60; k++) {
    const p: LonLat = [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)];
    if (geoContains(f, p)) out.push(p);
  }
  return out;
};
const towns: Stop[] = ["nicomedia", "nicaea", "prusa", "claudiopolis", "amastris", "sinope", "amisus"];
export const DOTS: Dot[] = [
  ...towns.map((t, i) => ({ at: at(t), from: cue("S7", "towns", 1, -0.4) + i * 2, to: lineEnd("S7") + s(1.0), size: 7 })),
  ...scatter("Bithynia", 26, 7).map((p, i) => ({ at: p, from: cue("S7", "villages", 1, -0.2) + i, to: lineEnd("S7") + s(1.0), size: 4.5 })),
  ...scatter("Bithynia", 60, 11).map((p, i) => ({ at: p, from: cue("S7", "farms", 1, -0.2) + Math.round(i * 0.6), to: lineEnd("S7") + s(1.0), size: 3 })),
];

export const MAP_PILLS: Pill[] = [
  { from: cue("S6", "measured", 1, -0.2), to: lineEnd("S6") + s(0.3), text: "14,000+ KM", sub: "MEASURED ON OUR MAP", at: [24.0, 33.6] },
];

export const CAPTIONS: Caption[] = [
  { from: cue("S1", "today", 1, 0.2), to: S2 + s(0.2), tags: ["HISTORY"], title: "2.3 BILLION CHRISTIANS · 2020", source: "Pew Research Center (2025): 28.8% of the world", icon: "cross" },
  { from: S3 + s(0.2), to: lineEnd("S3") + s(0.1), tags: ["SCRIPTURE", "HISTORY"], title: "THE CRUCIFIXION · c. AD 30", source: "The Gospels · Tacitus, Annals 15.44", icon: "cross" },
  { from: S5 + s(0.2), to: lineEnd("S5") + s(0.2), tags: ["SCRIPTURE"], title: "THE CIRCLE WIDENS", source: "Acts 8:5–8, 8:26–39, 11:26 · the queen of Kush (Meroë)", icon: "water" },
  { from: cue("S7", "around"), to: lineEnd("S7") + s(0.5), tags: ["HISTORY"], title: "PLINY THE YOUNGER · c. AD 112", source: "Letters 10.96, to the emperor Trajan", icon: "letter" },
];

export const HEROES: Hero[] = [
  { id: "pentecost", from: cue("S4", "pentecost", 1, -0.3), to: cue("S4", "each", 1, -0.3), tags: ["SCRIPTURE"], title: "PENTECOST", source: "Acts 2:1–11 · the peoples named in Jerusalem" },
  { id: "paul", from: S6 + s(0.1), to: lineEnd("S6") + s(0.2), tags: ["SCRIPTURE"], title: "PAUL OF TARSUS", source: "Acts 9, 13–28 · his letters" },
];

// The Acts 1:8 card (S2), and the chapter cards (timeline.ts CHAPTERS)
export const SCRIPTURE_CARDS = [{ from: cue("S2", "you", 1, -0.5), to: cue("S2", "took", 1, 0.2), ref: "ACTS 1:8", text: "“You will be my witnesses in Jerusalem, and in all Judea and Samaria, and to the ends of the earth.”" }];

// The year counter, and the playhead on the timeline ruler
export const YEARS: YearKey[] = [
  { f: 0, value: 2020, label: "TODAY" },
  { f: cue("S2", "took", 1, -0.4), value: 2020, label: "TODAY" },
  { f: cue("S2", "journey"), value: 30, label: "c. AD 30", roll: true },
  { f: S5, value: 30, label: "c. AD 30" },
  { f: S5 + s(0.6), value: 34, label: "AD 30s", roll: true },
  { f: S6 + s(0.4), value: 34, label: "AD 30s" },
  { f: cue("S6", "paul"), value: 62, label: "c. AD 34–62", roll: true },
  { f: S7 + s(0.2), value: 62, label: "c. AD 34–62" },
  { f: cue("S7", "112"), value: 112, label: "c. AD 112", roll: true },
];
// "est. Christians" is shown only where Pew gives a figure (1910 and 2020): here, today
export const EST = [{ from: cue("S1", "today", 1, -0.2), to: cue("S2", "took", 1, -0.4), text: "est. 2.3 billion · Pew" }];

export const SFX: Sfx[] = [
  { file: "sfx/flight-1", f: cue("S2", "former", 1, -0.5), volume: 0.12 },
  { file: "sfx/flight-2", f: cue("S2", "emperor", 1, -0.5), volume: 0.12 },
  { file: "sfx/flight-3", f: cue("S2", "stone", 1, -0.5), volume: 0.12 },
  { file: "sfx/flight-4", f: cue("S2", "king", 1, -0.5), volume: 0.12 },
  { file: "sfx/dive-whoosh", f: cue("S2", "jerusalem", 1, -1.4), volume: 0.2 },
  { file: "sfx/light-swell", f: cue("S2", "you", 1, -1.2), volume: 0.14 },
  { file: "sfx/flight-2", f: S3 - s(1.6), volume: 0.16 },
  { file: "sfx/bloom-minor", f: cue("S4", "pentecost"), volume: 0.16 },
  { file: "sfx/flight-1", f: cue("S4", "acts", 1, -1.2), volume: 0.14 },
  { file: "sfx/flight-3", f: cue("S5", "samaria", 1, -1.4), volume: 0.13 },
  { file: "sfx/flight-4", f: cue("S6", "saul", 1, -1.2), volume: 0.13 },
  { file: "sfx/flight-2", f: cue("S7", "governor", 1, -1.4), volume: 0.13 },
  { file: "sfx/bloom-minor", f: cue("S7", "towns", 1, -0.3), volume: 0.12 },
];

// ---------- The cinematic shots ----------
export const CLIPS: Clip[] = [
  // Pentecost (Acts 2:2-3): the wind and the flames, as the peoples hear "in their own language"
  { id: "pentecost", file: "footage/02-pentecost.mp4", from: cue("S4", "each", 1, -0.4), to: lineEnd("S4") + s(1.0), srcStart: 2.3 },
  // In chains to Rome (Acts 27-28:20): a held breath after Paul's line; "But would it survive without them?" starts over it
  { id: "paul-ship", file: "footage/03-paul-ship.mp4", from: lineEnd("S6") + s(0.25), to: cue("S7", "around", 1, -0.25), srcStart: 0.8 },
];
// each shot's own sound (earshot), under the narration
SFX.push(
  { file: "sfx/rise", f: cue("S4", "each", 1, -0.6), volume: 0.16 },
  { file: "sfx/fire", f: cue("S4", "heard", 1, -0.4), volume: 0.1 },
  { file: "sfx/surf", f: lineEnd("S6") + s(0.2), volume: 0.22 },
);

setCameraKeys(cams);
setTiltWindows(tilts);
