// What happens on the map, scene by scene (scene numbers = SCRIPT.md / BLUEPRINT.md). Every event is
// timed to a spoken word (cue(line, word)), so the picture follows the takes' own pace.
import { geoBounds, geoContains, geoDistance } from "d3-geo";
import paulRoute from "./paul-route.json";
import { C, LonLat, Mode, PAUL_COLORS, REGION, Stop, View, at } from "./data";
import { CHAPTERS, FPS, cue, lineEnd, lineStart, setCameraKeys, CamKey } from "./timeline";
import { TiltWindow, setTiltWindows } from "./tilt";

export type Tag = "SCRIPTURE" | "HISTORY" | "ARCHAEOLOGY";
export type IconName = "cross" | "water" | "letter" | "scroll" | "chain" | "flame" | "crown" | "house" | "coin";

export type Overlay = { region: string; color: string; from: number; to: number; fill?: number; stroke?: string; label?: string; labels?: { at: LonLat; from: number; to: number }[] };
export type Lift = { region: string; from: number; to: number; color: string; strength?: number; warm?: boolean; label?: string; labelAt?: LonLat };
export type Pt = [number, number, Mode];
export type Route = { id: string; pts: Pt[]; color: string; from: number; dur: number; to: number; style?: "solid" | "approx"; width?: number };
// Map markers: a pin's label with an icon medallion in its theme's colour (MARK below)
export type MarkerIcon = "church" | "flame" | "crown" | "cross" | "coin" | "scroll" | "ship" | "chain" | "people" | "temple" | "sword" | "dove" | "book" | "stele" | "letter" | "water" | "walk";
export type Pin = { name: string; at: LonLat; from: number; to: number; icon?: MarkerIcon; color?: string };
// the marker colours: faith gold, persecution red, rulers violet, writings cyan, archaeology emerald, people orange
export const MARK = { faith: "#ffc93c", persecution: "#ff4a3d", ruler: "#a66bff", writing: "#22d3ff", archaeology: "#1fe39a", people: "#ff8a00" };
export type Dot = { at: LonLat; from: number; to: number; size?: number };
export type Pulse = { at: LonLat; from: number; color: string; rings?: number };
export type Arc = { a: LonLat; b: LonLat; from: number; to: number; color: string; thin?: boolean; burst?: boolean; dur?: number };
export type Caption = { from: number; to: number; tags: Tag[]; title: string; source: string; icon?: IconName };
// An evidence moment (replaces the old hero cards): the real object, full screen, in one or more
// plates (museum photos in public/evidence, public domain or CC, credited on screen). size: the
// image's pixel size; fit "object" = a lit object on black, "photo" = fills the frame. focus: where
// the push-in heads (fractions of the image); marks draw on their spoken word.
export type Mark = { kind: "ring" | "box"; f: number; at: [number, number]; r?: number; rect?: [number, number, number, number]; label?: string; labelAt?: [number, number] };
export type Plate = { file: string; size: [number, number]; from: number; to: number; fit?: "object" | "photo"; boxes?: { f: number; rect: [number, number, number, number]; dur?: number }[]; focus?: [number, number]; zoom?: [number, number]; marks?: Mark[]; credit: string };
export type Evidence = { id: string; from: number; to: number; plates: Plate[]; tags: Tag[]; title: string; source: string };
export type YearKey = { f: number; value: number; label: string; roll?: boolean };
export type Glow = { from: number; to: number; fadeIn: number; fadeOut: number };
export type Pill = { from: number; to: number; text: string; sub?: string; at: LonLat };
export type Sfx = { file: string; f: number; volume: number };
// Kinetic headline words (the hook lines): each word slams in on the frame it is spoken.
// y: the block's vertical centre (px); size: font size; dim: how much the map darkens behind it.
export type PunchWord = { text: string; f: number; color?: string };
export type Punch = { from: number; to: number; lines: PunchWord[][]; y?: number; size?: number; dim?: number };
// A city on fire (Rome, AD 64): a flickering glow and embers rising off the map
export type Fire = { at: LonLat; from: number; to: number };
// The big number of the cold open: a counter that rolls up, then the "3 in 10" row
export type Stat = { from: number; to: number; rollFrom: number; rollTo: number; value: number; label: string; source: string; ratioAt: number; ratio: number; ratioText: string };
// A cinematic shot (SHOTS.md): a Veo clip (public/footage, muted, cropped 1.07x to remove the Veo mark)
// or one of our 3D renders, over the map. srcStart: seconds into the source; rate: playback speed.
export type Clip = { id: string; file: string; from: number; to: number; srcStart: number; rate?: number; zoom?: number; origin?: string };

const s = (sec: number) => Math.round(sec * FPS);
const toPts = (stops: (Stop | LonLat)[], mode: Mode = "land"): Pt[] =>
  stops.map((x) => {
    const p = typeof x === "string" ? at(x) : x;
    return [p[0], p[1], mode];
  });

// ---------- Views ----------
const SPACE: View = { lon: 18, lat: 24, radius: 400 };
const SPACE_TURNED: View = { lon: 28, lat: 27, radius: 410 };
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
  // the hook: we open already on the ground, tilted over Jerusalem in the dark ("A man executed by
  // Rome"), push in to the one city, then rocket out to space as the promise's routes burst across
  // the world, and land on the whole Earth for "Today, 2.3 billion"
  { f: 0, v: { lon: 35.0, lat: 31.2, radius: 7200 } },
  { f: cue("S1", "one", 1, 0.1), v: { lon: 35.22, lat: 31.74, radius: 12500 } },
  { f: cue("S1", "promise", 1, -0.1), v: { lon: 35.22, lat: 31.77, radius: 13200 } },
  { f: cue("S1", "impossible", 1, 0.8), v: { lon: 31, lat: 29, radius: 470 } },
  { f: cue("S1", "today", 1, 0.2), v: { lon: 27, lat: 26, radius: 440 } },
  { f: lineEnd("S1"), v: { lon: 21, lat: 24, radius: 420 } },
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
];

const tilts: TiltWindow[] = [
  // already tilted on the first frame (the window starts a ramp earlier), out as the camera rockets up
  { from: -48, to: cue("S1", "promise", 1, -0.3), yaw: [-9, 3], zoom: [1.14, 1.2] },
  { from: S3 - s(0.6), to: lineEnd("S3") - s(1.2), yaw: [-6, 5], zoom: [1.12, 1.16] },
  { from: cue("S7", "governor"), to: lineEnd("S7") + s(1.0), yaw: [5, -4], zoom: [1.08, 1.12] },
  // the 3D camera is the norm on the map: each scene tilted back with a slow orbit (wide views a
  // little flatter so the far coast stays on screen)
  { from: cue("S2", "jerusalem", 1, -0.2), to: lineEnd("S2") + s(0.4), yaw: [6, -3], zoom: [1.08, 1.12], pitch: 34 },
  { from: cue("S4", "pentecost", 1, -0.4), to: cue("S4", "each", 1, -0.6), yaw: [-7, 2], zoom: [1.04, 1.08], pitch: 34 },
  { from: S5, to: lineEnd("S5") + s(0.3), yaw: [4, -5], zoom: [1.04, 1.08], pitch: 34 },
  { from: S6 + s(0.2), to: lineEnd("S6"), yaw: [-6, 5], zoom: [1.05, 1.09], pitch: 36 },
];

// S1: every country, lit faint gold ("in almost every country"); it drains as the years run back
export const GLOWS: Glow[] = [{ from: cue("S1", "today", 1, -0.3), to: cue("S2", "former", 1, 0.2), fadeIn: s(1.2), fadeOut: s(0.8) }];

export const OVERLAYS: Overlay[] = [
  // the hook: "executed by Rome": the empire's red washes over the land
  { region: "RomanEmpire", color: C.rome, from: cue("S1", "rome", 1, -0.25), to: cue("S1", "small", 1, 0.3), fill: 0.34 },
  {
    region: "RomanEmpire",
    color: C.rome,
    from: S3 - s(0.8),
    to: lineStart("S8") - s(1.4), // under the Chapter II card it gives way to the later empire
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
  { region: "Judea", color: "#ffb020", from: cue("S3", "crucified", 1, -0.3), to: lineEnd("S3") + s(0.2), label: "JUDEA", labelAt: [34.95, 31.55] },
  { region: "Kush", color: "#ff6b3d", from: cue("S5", "cush", 1, -0.2), to: lineEnd("S5"), strength: 0.8, label: "KUSH", labelAt: [33.4, 14.7] },
  { region: "Bithynia", color: "#22d3ff", from: cue("S7", "governor", 1, 0.3), to: lineEnd("S7") + s(0.8), label: "BITHYNIA AND PONTUS", labelAt: [32.2, 40.35] },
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
  { name: "IRELAND", icon: "chain", color: MARK.persecution, at: at("ireland"), from: cue("S2", "former", 1, 0.2), to: cue("S2", "emperor", 1, -0.1) },
  { name: "ROME", icon: "crown", color: MARK.ruler, at: at("rome"), from: cue("S2", "emperor", 1, 0.0), to: cue("S2", "stone", 1, -0.1) },
  { name: "XI'AN", icon: "stele", color: MARK.archaeology, at: at("xian"), from: cue("S2", "stone", 1, 0.1), to: cue("S2", "king", 1, -0.1) },
  { name: "KONGO", icon: "letter", color: MARK.writing, at: at("kongo"), from: cue("S2", "king", 1, 0.1), to: cue("S2", "and", 1, 0.2) },
  { name: "JERUSALEM", icon: "cross", color: MARK.faith, at: at("jerusalem"), from: cue("S2", "jerusalem", 1, -0.2), to: cue("S2", "you", 1, -0.3) },
  { name: "JERUSALEM", icon: "cross", color: MARK.persecution, at: at("jerusalem"), from: S3 + s(0.5), to: lineEnd("S3") },
  ...ACTS2.map(([word, stop]) => ({ name: PEOPLE[stop], icon: "people" as const, color: MARK.people, at: at(stop), from: cue("S4", word, 1, -0.1), to: lineEnd("S4") })),
  { name: "SAMARIA", icon: "people", color: MARK.people, at: at("sebaste"), from: cue("S5", "samaria"), to: lineEnd("S5") },
  { name: "GAZA", icon: "water", color: MARK.faith, at: at("gaza"), from: cue("S5", "gaza"), to: lineEnd("S5") },
  { name: "MEROË", icon: "crown", color: MARK.ruler, at: at("meroe"), from: cue("S5", "cush", 1, 0.5), to: lineEnd("S5") },
  { name: "ANTIOCH", icon: "church", color: MARK.faith, at: at("antioch"), from: cue("S5", "antioch", 1, 0.4), to: lineEnd("S5") },
  { name: "TARSUS", icon: "scroll", color: MARK.writing, at: [34.89, 36.92], from: cue("S6", "saul"), to: cue("S6", "rome", 1, -0.3) },
  { name: "ROME", icon: "chain", color: MARK.persecution, at: at("rome"), from: cue("S6", "rome"), to: S7 },
  { name: "NICOMEDIA", icon: "letter", color: MARK.writing, at: at("nicomedia"), from: cue("S7", "wrote", 1, -0.2), to: lineEnd("S7") + s(0.4) },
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
  { from: cue("S3", "around", 1, 0.2), to: lineEnd("S3") + s(0.1), tags: ["SCRIPTURE", "HISTORY"], title: "THE CRUCIFIXION · c. AD 30", source: "The Gospels · Tacitus, Annals 15.44", icon: "cross" },
  { from: S5 + s(0.2), to: lineEnd("S5") + s(0.2), tags: ["SCRIPTURE"], title: "THE CIRCLE WIDENS", source: "Acts 8:5–8, 8:26–39, 11:26 · the queen of Kush (Meroë)", icon: "water" },
  { from: cue("S7", "around"), to: lineEnd("S7") + s(0.5), tags: ["HISTORY"], title: "PLINY THE YOUNGER · c. AD 112", source: "Letters 10.96, to the emperor Trajan", icon: "letter" },
];

// The evidence moments (Pentecost and Paul have none: the map and the shots carry them)
export const EVIDENCE: Evidence[] = [];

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
export const EST = [{ from: S2 + s(0.4), to: cue("S2", "took", 1, -0.4), text: "est. 2.3 billion · Pew" }];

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

// ---------- The hook (S1): the first 17 seconds ----------
// No slow globe: every phrase gets a picture. "A man executed by Rome" over a dark, tilted Jerusalem
// as Rome's red washes over it; "a small group of followers in one city": about 120 lights (Acts
// 1:15) in Jerusalem; "a promise that sounded impossible": the camera rockets out to space as gold
// lines burst from Jerusalem to the places this film will go; "Today, 2.3 billion": the counter.
export const PUNCHES: Punch[] = [
  {
    from: cue("S1", "a", 1, -0.1),
    to: cue("S1", "small", 1, -0.35),
    size: 108,
    dim: 0.5,
    lines: [
      [{ text: "A MAN", f: cue("S1", "man", 1, -0.05) }],
      [
        { text: "EXECUTED", f: cue("S1", "executed", 1, -0.05) },
        { text: "BY", f: cue("S1", "by", 1, -0.05) },
        { text: "ROME", f: cue("S1", "rome", 1, -0.05), color: "#ff6a55" },
      ],
    ],
  },
  {
    from: cue("S1", "small", 1, -0.1),
    to: cue("S1", "and", 1, -0.1),
    y: 860,
    size: 68,
    dim: 0.2,
    lines: [
      [
        { text: "A SMALL GROUP", f: cue("S1", "small", 1, -0.05) },
        { text: "·", f: cue("S1", "one", 1, -0.1), color: "#ffc93c" },
        { text: "ONE CITY", f: cue("S1", "one", 1, -0.05), color: "#ffc93c" },
      ],
    ],
  },
  {
    from: cue("S1", "and", 1, -0.1),
    to: cue("S1", "today", 1, -0.5),
    y: 190,
    size: 64,
    lines: [
      [
        { text: "A PROMISE", f: cue("S1", "promise", 1, -0.05) },
        { text: "THAT SOUNDED", f: cue("S1", "sounded", 1, -0.05) },
      ],
      [{ text: "IMPOSSIBLE", f: cue("S1", "impossible", 1, -0.05), color: "#ffc93c" }],
    ],
  },
];
export const STATS: Stat[] = [
  {
    from: cue("S1", "today", 1, -0.1),
    to: S2 + s(0.5),
    rollFrom: cue("S1", "today", 1, 0.1),
    rollTo: cue("S1", "billion", 1, 0.2),
    value: 2_300_000_000,
    label: "CHRISTIANS TODAY",
    source: "Pew Research Center (2025) · figures for 2020",
    ratioAt: cue("S1", "three", 1, -0.1),
    ratio: 3,
    ratioText: "NEARLY 3 IN EVERY 10 PEOPLE · 28.8%",
  },
];
export const HUD_IN = cue("S1", "today", 1, -0.3);
// the globe slides right while the counter holds the left of the frame
export const GLOBE_SHIFTS = [{ from: cue("S1", "today", 1, -0.2), to: S2 + s(0.4), cx: 1200, ease: s(0.9) }];

// About 120 believers in Jerusalem (Acts 1:15): lights within a few km of the city (illustrative)
const SEED = (() => {
  const r = rng(120);
  return Array.from({ length: 120 }, () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.07;
    return [at("jerusalem")[0] + Math.cos(a) * d * 1.18, at("jerusalem")[1] + Math.sin(a) * d] as LonLat;
  });
})();
DOTS.push(...SEED.map((p, i) => ({ at: p, from: cue("S1", "small", 1, -0.1) + Math.round(i * 0.42), to: cue("S1", "impossible", 1, 0.2), size: 1.9 })));
MAP_PILLS.push({ from: cue("S1", "followers", 1, -0.1), to: cue("S1", "promise", 1, 0.1), text: "ABOUT 120", sub: "ACTS 1:15", at: [35.23, 31.93] });

// The promise: gold lines burst from Jerusalem to the places the film will go (the routes are
// illustrative: straight great-circle lines, not the journeys)
const BURST: Stop[] = ["rome", "ireland", "canterbury", "iceland", "kyiv", "aksum", "kongo", "victoriafalls", "serampore", "xian", "seoul", "kagoshima", "manila", "tenochtitlan", "cajamarca", "roxbury", "tahiti", "bayofislands"];
const BURST_FROM = cue("S1", "promise", 1, -0.1);
ARCS.push(
  ...BURST.map((stop, i) => ({
    a: at("jerusalem"),
    b: at(stop),
    from: BURST_FROM + Math.round(i * 2.2),
    to: cue("S1", "today", 1, 1.4),
    color: C.gold,
    burst: true,
    dur: 34 + (i % 4) * 6,
  })),
);
PULSES.push({ at: at("jerusalem"), from: BURST_FROM, color: C.gold, rings: 3 });
SFX.push(
  { file: "sfx/boom-2", f: 0, volume: 0.16 },
  { file: "sfx/boom-3", f: cue("S1", "rome", 1, -0.08), volume: 0.13 },
  { file: "sfx/bloom-minor", f: cue("S1", "one", 1, -0.1), volume: 0.12 },
  { file: "sfx/rise", f: cue("S1", "and", 1, -0.5), volume: 0.16 },
  { file: "sfx/dive-whoosh", f: BURST_FROM - 2, volume: 0.2 },
  { file: "sfx/bloom-major", f: cue("S1", "today", 1, -0.2), volume: 0.15 },
  { file: "sfx/light-gong", f: cue("S1", "billion", 1, 0.1), volume: 0.08 },
);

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

// ---------- II · The Empire (AD 64–380) ----------
const S8 = lineStart("S8");
const S9 = lineStart("S9");
const S11 = lineStart("S11");
const S12 = lineStart("S12");
const S13 = lineStart("S13");
const ROME_CITY: View = { lon: 12.9, lat: 41.4, radius: 3600 };
const CARTHAGE: View = { lon: 10.6, lat: 36.6, radius: 3600 };
const DURA: View = { lon: 40.4, lat: 34.6, radius: 3800 };
const ARMENIA: View = { lon: 43.6, lat: 39.4, radius: 2900 };
const MILAN: View = { lon: 10.6, lat: 43.9, radius: 3500 };
const EMPIRE: View = { lon: 17.5, lat: 39.5, radius: 1200 };
const NICAEA: View = { lon: 29.9, lat: 40.2, radius: 3900 };
const AKSUM_V: View = { lon: 38.2, lat: 14.6, radius: 2700 };
cams.push(
  // under the card, from Bithynia to Rome
  { f: S8 - s(0.4), v: ROME_CITY },
  { f: cue("S8", "rome", 1, 0.5), v: { ...ROME_CITY, lon: 12.6, radius: 3900 } },
  { f: cue("S8", "carthage", 1, -0.1), v: CARTHAGE },
  { f: lineEnd("S8") + s(0.3), v: { ...CARTHAGE, lon: 10.4, radius: 3900 } },
  // across the eastern Mediterranean to the Euphrates
  { f: S9 + s(1.4), v: { lon: 26.5, lat: 36.0, radius: 1500 } },
  { f: cue("S9", "dura", 1, -0.1), v: DURA },
  { f: lineEnd("S9"), v: { ...DURA, lon: 40.6, radius: 4400 } },
  { f: cue("S10", "armenia", 1, -0.3), v: ARMENIA },
  { f: lineEnd("S10") + s(0.2), v: { ...ARMENIA, lon: 44.0, radius: 3100 } },
  // a whip west to Rome, the Milvian Bridge, then Milan, then the whole empire as freedom comes
  { f: cue("S11", "everything", 1, 0.2), v: { lon: 12.6, lat: 42.3, radius: 3000 } },
  { f: cue("S11", "milvian", 1, 0.2), v: { lon: 12.5, lat: 41.95, radius: 5200 } },
  { f: cue("S11", "milan"), v: MILAN },
  { f: cue("S11", "freedom", 1, -0.3), v: { ...MILAN, radius: 3300 } },
  { f: lineEnd("S11") + s(0.5), v: EMPIRE },
  // Nicaea: the lines converge across the whole map, then the push into the city
  { f: cue("S12", "them", 1, 0.2), v: { ...EMPIRE, lon: 18.5, radius: 1260 } },
  { f: cue("S12", "churches"), v: NICAEA },
  { f: S13 - s(0.5), v: { ...NICAEA, radius: 4200 } },
  // south, down the Red Sea, to Aksum
  { f: cue("S13", "in", 1, -0.2), v: { lon: 35.5, lat: 27.0, radius: 1500 } },
  { f: cue("S13", "ezana", 1, 0.3), v: AKSUM_V },
  { f: lineEnd("S13") + s(0.3), v: { ...AKSUM_V, lon: 38.6, radius: 3000 } },
  // 380: the whole empire
  { f: cue("S14", "emperor"), v: { ...EMPIRE, lon: 19.5 } },
  { f: cue("S14", "but"), v: { ...EMPIRE, lon: 18.5, radius: 1150 } },
  { f: lineEnd("S14") + s(2.0), v: { ...EMPIRE, lon: 18.2, radius: 1120 } },
);
tilts.push(
  { from: S8 - s(1.2), to: cue("S8", "perpetua", 1, -0.3), yaw: [6, -4], zoom: [1.06, 1.1], pitch: 38 },
  { from: S9 + s(0.6), to: lineEnd("S9") + s(0.2), yaw: [-5, 4], zoom: [1.08, 1.12] },
  { from: cue("S10", "armenia", 1, -0.5), to: lineEnd("S10"), yaw: [4, -4], zoom: [1.08, 1.12] },
  { from: S11 - s(0.2), to: lineEnd("S11") + s(0.4), yaw: [-5, 5], zoom: [1.06, 1.1], pitch: 36 },
  // Nicaea: the bishops' lines converge across a tilted empire
  { from: S12, to: cue("S12", "creed", 1, -0.4), yaw: [7, -3], zoom: [1.04, 1.07], pitch: 32 },
  { from: S13, to: lineEnd("S13") + s(0.2), yaw: [-4, 4], zoom: [1.06, 1.1] },
  { from: lineStart("S14"), to: lineEnd("S14") + s(1.6), yaw: [-6, 4], zoom: [1.04, 1.07], pitch: 32 },
);

// The empire (1st-4th c.: Britain and Mauretania in, Dacia out), red; ivory once Christians may
// worship freely (313); gold when Theodosius makes the faith of Nicaea its own (380)
OVERLAYS.push(
  {
    region: "RomanEmpire4c",
    color: C.rome,
    from: lineStart("S8") - s(2.2),
    to: cue("S11", "freedom", 1, 0.5),
    fill: 0.2,
    label: "ROMAN EMPIRE · AD 64–313 · APPROXIMATE",
    labels: [{ at: [16.6, 40.1], from: cue("S11", "everything", 1, 0.4), to: cue("S11", "312", 1, 0.6) }],
  },
  {
    region: "RomanEmpire4c",
    color: "#5cf0b0",
    stroke: "#c8ffe6",
    from: cue("S11", "freedom", 1, -0.4),
    to: cue("S14", "empire", 1, 0.6),
    fill: 0.15,
    label: "FREEDOM TO WORSHIP · AD 313",
    labels: [{ at: [14.0, 37.2], from: cue("S11", "worship", 1, 0.2), to: lineEnd("S11") + s(1.4) }],
  },
  {
    region: "RomanEmpire4c",
    color: C.gold,
    stroke: "#ffe6a0",
    from: cue("S14", "empire", 1, -0.2),
    to: lineEnd("S14") + s(2.0),
    fill: 0.3,
    label: "ROMAN EMPIRE · AD 380",
    labels: [{ at: [14.0, 37.2], from: cue("S14", "christian", 1, -0.6), to: cue("S14", "stay", 1, 0.2) }],
  },
);
LIFTS.push(
  { region: "Armenia", color: "#ff8a00", from: cue("S10", "armenia", 1, -0.2), to: lineEnd("S10") + s(0.3), label: "ARMENIA", labelAt: [44.0, 39.0] },
  { region: "Aksum", color: "#1fe39a", from: cue("S13", "aksum", 1, -0.1), to: lineEnd("S13") + s(0.2), label: "AKSUM", labelAt: [38.3, 12.7] },
);

// Nicaea (325): Eusebius counts "more than 250" bishops, Athanasius about 300. One line per bishop
// (280), from cities spread as the lists of signatures are: most from the Greek East (Asia Minor,
// Syria, Egypt), a few from the West; Spain (Hosius of Córdoba) and Persia (John "of Persia") are
// drawn as they are named. Where each line starts is illustrative, and the caption says so.
const scatterIn = (region: string, box: [number, number, number, number], n: number, seed: number): LonLat[] => {
  const f = { type: "Feature" as const, properties: {}, geometry: REGION(region).geo };
  const r = rng(seed);
  const out: LonLat[] = [];
  for (let k = 0; out.length < n && k < n * 200; k++) {
    const p: LonLat = [box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2])];
    if (geoContains(f, p)) out.push(p);
  }
  return out;
};
const BISHOPS: LonLat[] = [
  ...scatterIn("RomanEmpire4c", [26, 41, 36, 42.2], 112, 3), // Asia Minor
  ...scatterIn("RomanEmpire4c", [34.5, 39.5, 30.8, 37.6], 64, 5), // Syria, Phoenicia, Palestine
  ...scatterIn("RomanEmpire4c", [25, 33.2, 24.5, 31.6], 42, 9), // Egypt and Libya
  ...scatterIn("RomanEmpire4c", [19.5, 29, 36.4, 44.5], 30, 13), // Greece, Macedonia, Thrace
  ...scatterIn("RomanEmpire4c", [-2, 16, 33, 46], 12, 17), // Italy, Gaul, Africa
  ...([at("carthage"), at("rome"), at("vagharshapat"), [41.0, 37.1], [43.4, 36.3], [38.8, 37.2]] as LonLat[]), // Carthage, Rome's legates; Armenia; beyond the Euphrates
].filter((p) => geoDistance(p, at("nicaea")) > 0.02);
const NICAEA_FROM = cue("S12", "bishops", 1, -0.1);
const NICAEA_SPAN = cue("S12", "300") - NICAEA_FROM;
const NICAEA_TO = lineEnd("S12") + s(1.5);
const order = (() => {
  const r = rng(29);
  return BISHOPS.map((p) => ({ p, k: r() })).sort((a, b) => a.k - b.k);
})();
ARCS.push(
  ...order.map(({ p }, i) => ({
    a: p,
    b: at("nicaea"),
    from: NICAEA_FROM + Math.round(Math.pow(i / order.length, 0.85) * NICAEA_SPAN),
    to: NICAEA_TO,
    color: C.gold,
    thin: true,
    dur: 26,
  })),
  { a: at("cordoba"), b: at("nicaea"), from: cue("S12", "spain", 1, -0.2), to: NICAEA_TO, color: C.gold, dur: 30 },
  { a: at("ctesiphon"), b: at("nicaea"), from: cue("S12", "persia", 1, -0.3), to: NICAEA_TO, color: C.gold, dur: 26 },
);

PINS.push(
  { name: "ROME · AD 64", icon: "flame", color: MARK.persecution, at: at("rome"), from: cue("S8", "64", 1, -0.1), to: cue("S8", "carthage", 1, -0.6) },
  { name: "CARTHAGE · AD 203", icon: "book", color: MARK.persecution, at: at("carthage"), from: cue("S8", "203", 1, 0.3), to: cue("S8", "perpetua", 1, -0.2) },
  { name: "DURA-EUROPOS", icon: "church", color: MARK.archaeology, at: at("dura"), from: cue("S9", "dura", 1, -0.1), to: lineEnd("S9") + s(0.2) },
  { name: "MILVIAN BRIDGE · 312", icon: "sword", color: MARK.ruler, at: at("milvian"), from: cue("S11", "312", 1, 0.1), to: cue("S11", "313", 1, -0.1) },
  { name: "MILAN · 313", icon: "scroll", color: MARK.faith, at: at("milan"), from: cue("S11", "milan", 1, -0.2), to: lineEnd("S11") + s(0.3) },
  { name: "SPAIN", icon: "people", color: MARK.people, at: at("cordoba"), from: cue("S12", "spain", 1, -0.1), to: cue("S12", "churches", 1, -0.3) },
  { name: "PERSIA", icon: "people", color: MARK.people, at: at("ctesiphon"), from: cue("S12", "persia", 1, -0.2), to: cue("S12", "churches", 1, -0.3) },
  { name: "NICAEA", icon: "temple", color: MARK.faith, at: at("nicaea"), from: cue("S12", "nicaea", 1, -0.1), to: NICAEA_TO },
  { name: "THESSALONICA · 380", icon: "crown", color: MARK.ruler, at: at("thessalonica"), from: cue("S14", "theodosius"), to: cue("S14", "christian", 1, -0.2) },
);
PINS.push(
  { name: "TIRIDATES III", icon: "crown", color: MARK.ruler, at: at("vagharshapat"), from: cue("S10", "tiridates", 1, -0.2), to: lineEnd("S10") + s(0.2) },
  { name: "KING EZANA", icon: "coin", color: MARK.archaeology, at: at("aksum"), from: cue("S13", "ezana", 1, -0.1), to: cue("S13", "coins", 1, -0.3) },
);
PULSES.push(
  { at: at("rome"), from: cue("S8", "fire"), color: C.rome, rings: 2 },
  { at: at("carthage"), from: cue("S8", "203", 1, 0.3), color: C.rome, rings: 1 },
  { at: at("dura"), from: cue("S9", "church"), color: C.gold, rings: 2 },
  { at: at("milan"), from: cue("S11", "freedom"), color: C.gold, rings: 2 },
  { at: at("nicaea"), from: cue("S12", "300"), color: C.gold, rings: 3 },
  { at: at("aksum"), from: cue("S13", "cross"), color: C.gold, rings: 2 },
  { at: at("thessalonica"), from: cue("S14", "380", 1, 0.2), color: C.gold, rings: 1 },
);
MAP_PILLS.push({ from: cue("S12", "300", 1, -0.1), to: NICAEA_TO, text: "250–300 BISHOPS", sub: "EUSEBIUS · ATHANASIUS", at: [29.8, 43.4] });

// 395 foreshadowed: a faint dashed seam where the empire will split (told in Chapter III)
ROUTES.push({
  id: "seam",
  pts: [[19.4, 45.1, "land"], [19.3, 44.0, "land"], [19.5, 42.6, "land"], [19.6, 41.8, "sea"], [18.8, 39.6, "sea"], [19.2, 33.5, "sea"], [19.2, 30.6, "land"]],
  color: "#ffffff",
  from: cue("S14", "stay", 1, -0.2),
  dur: s(1.6),
  to: lineEnd("S14") + s(1.8),
  style: "approx",
});

CAPTIONS.push(
  { from: cue("S8", "64", 1, -0.2), to: cue("S8", "203", 1, -0.5), tags: ["HISTORY"], title: "NERO BLAMES THE CHRISTIANS · AD 64", source: "Tacitus, Annals 15.44", icon: "flame" },
  { from: cue("S8", "perpetua", 1, 0.2), to: lineEnd("S8") + s(0.3), tags: ["HISTORY"], title: "PERPETUA · CARTHAGE, AD 203", source: "The Passion of Perpetua and Felicity: her prison diary, in her own words", icon: "letter" },
  { from: cue("S10", "armenia", 1, -0.1), to: lineEnd("S10") + s(0.2), tags: ["HISTORY"], title: "ARMENIA · c. 301–314", source: "King Tiridates III is baptised; the exact year is debated", icon: "crown" },
  { from: cue("S11", "312", 1, -0.1), to: cue("S11", "313", 1, -0.4), tags: ["HISTORY"], title: "THE MILVIAN BRIDGE · AD 312", source: "Lactantius, On the Deaths of the Persecutors 44", icon: "cross" },
  { from: cue("S11", "313", 1, -0.2), to: lineEnd("S11") + s(0.5), tags: ["HISTORY"], title: "MILAN · AD 313", source: "Lactantius, On the Deaths of the Persecutors 48: freedom of worship", icon: "scroll" },
  { from: cue("S12", "nicaea", 1, -0.1), to: cue("S12", "creed", 1, -0.4), tags: ["HISTORY"], title: "THE COUNCIL OF NICAEA · AD 325", source: "Eusebius, Life of Constantine 3.7–8 · the lines' starting points are illustrative", icon: "scroll" },
  { from: cue("S14", "380", 1, -0.2), to: lineEnd("S14") + s(0.6), tags: ["HISTORY"], title: "THEODOSIUS · AD 380", source: "Theodosian Code 16.1.2: the faith of Nicaea for all his peoples", icon: "scroll" },
);
YEARS.push(
  { f: S8, value: 112, label: "c. AD 112" },
  { f: cue("S8", "64"), value: 64, label: "AD 64", roll: true },
  { f: cue("S8", "203", 1, -0.6), value: 64, label: "AD 64" },
  { f: cue("S8", "203"), value: 203, label: "AD 203", roll: true },
  { f: cue("S9", "240", 1, -0.6), value: 203, label: "AD 203" },
  { f: cue("S9", "240"), value: 240, label: "c. AD 240", roll: true },
  { f: cue("S10", "301", 1, -0.6), value: 240, label: "c. AD 240" },
  { f: cue("S10", "301"), value: 301, label: "c. AD 301–314", roll: true },
  { f: cue("S11", "312", 1, -0.6), value: 301, label: "c. AD 301–314" },
  { f: cue("S11", "312"), value: 312, label: "AD 312", roll: true },
  { f: cue("S11", "313", 1, -0.4), value: 312, label: "AD 312" },
  { f: cue("S11", "313"), value: 313, label: "AD 313", roll: true },
  { f: S12 - s(0.2), value: 313, label: "AD 313" },
  { f: cue("S12", "later"), value: 325, label: "AD 325", roll: true },
  { f: cue("S13", "340", 1, -0.6), value: 325, label: "AD 325" },
  { f: cue("S13", "340"), value: 340, label: "c. AD 340", roll: true },
  { f: cue("S14", "380", 1, -0.6), value: 340, label: "c. AD 340" },
  { f: cue("S14", "380"), value: 380, label: "AD 380", roll: true },
);
SFX.push(
  { file: "sfx/fire", f: cue("S8", "fire", 1, -0.3), volume: 0.1 },
  { file: "sfx/flight-3", f: cue("S8", "carthage", 1, -1.4), volume: 0.12 },
  { file: "sfx/flight-1", f: S9 + s(0.2), volume: 0.13 },
  { file: "sfx/bloom-minor", f: cue("S9", "church", 1, -0.1), volume: 0.12 },
  { file: "sfx/flight-2", f: cue("S10", "armenia", 1, -1.3), volume: 0.13 },
  { file: "sfx/flight-4", f: S11 - s(0.3), volume: 0.15 },
  { file: "sfx/flight-1", f: cue("S11", "milan", 1, -1.2), volume: 0.12 },
  { file: "sfx/light-swell", f: cue("S11", "freedom", 1, -0.8), volume: 0.13 },
  { file: "sfx/rise", f: cue("S12", "bishops", 1, -0.4), volume: 0.14 },
  { file: "sfx/bloom-major", f: cue("S12", "300", 1, -0.1), volume: 0.14 },
  { file: "sfx/flight-3", f: S13 - s(0.6), volume: 0.13 },
  { file: "sfx/light-gong", f: cue("S13", "cross", 1, -0.2), volume: 0.1 },
  { file: "sfx/light-swell", f: cue("S14", "empire", 1, -0.6), volume: 0.14 },
  { file: "sfx/boom-1", f: cue("S14", "stay", 1, -0.1), volume: 0.12 },
);
// Dura-Europos (S9), the real place: the ruins of the house church on "archaeologists found a
// house"; Yale's reconstructed baptistery on "its walls painted" (the push heads for the font and
// arch; the painted walls boxed); then one of its paintings, the procession of women, on "240"
const DU0 = cue("S9", "archaeologists", 1, -0.25);
const DU1 = lineEnd("S9") + s(0.4);
const DUP = cue("S9", "its", 1, -0.35);
const DUW = cue("S9", "240", 1, -0.5);
EVIDENCE.push({
  id: "dura",
  from: DU0,
  to: DU1,
  tags: ["ARCHAEOLOGY"],
  title: "DURA-EUROPOS · c. 240",
  source: "A house turned into a church · excavated by Yale, 1931–32",
  plates: [
    {
      file: "evidence/dura-house-church-ruins.jpg",
      size: [2048, 1536],
      from: DU0,
      to: DUP + s(0.5),
      fit: "photo",
      focus: [0.5, 0.45],
      zoom: [1, 1.08],
      marks: [{ kind: "box", f: cue("S9", "house", 1, -0.1), at: [0.5, 0.2], rect: [0.19, 0.24, 0.68, 0.46], label: "THE HOUSE CHURCH", labelAt: [0.53, 0.215] }],
      credit: "The house church at Dura-Europos today · Wikimedia Commons",
    },
    {
      file: "evidence/dura-baptistery-yale-z107.jpg",
      size: [1975, 1425],
      from: DUP,
      to: DUW + s(0.5),
      fit: "photo",
      focus: [0.45, 0.45],
      zoom: [1, 1.05],
      marks: [{ kind: "box", f: cue("S9", "painted", 1, -0.1), at: [0.7, 0.13], rect: [0.48, 0.17, 0.47, 0.53], label: "PAINTED WALLS", labelAt: [0.715, 0.235] }],
      credit: "The baptistery, reconstructed · Yale University Art Gallery, Dura-Europos archive (CC0)",
    },
    {
      file: "evidence/dura-procession-of-women.png",
      size: [1920, 1364],
      from: DUW,
      to: DU1,
      focus: [0.55, 0.4],
      zoom: [1, 1.05],
      credit: "Baptistery wall painting, procession of women, c. 240 · Yale University Art Gallery (CC0)",
    },
  ],
});

// Ezana's coins (S13), the real objects: the early gold coin with the crescent and disc (British
// Museum 1989,0518.41, c. 300-340) fills the frame; on "cross" it slides left and a later coin of
// Ezana (both faces) comes in, the crosses of its legend ringed one by one (top, bottom, sides)
const EZ0 = cue("S13", "coins", 1, -0.3);
const EZ1 = lineEnd("S13") + s(0.4);
const EZX = cue("S13", "cross", 1, -0.1);
const CNG_CROSSES: [number, number][] = [[0.246, 0.158], [0.283, 0.866], [0.077, 0.534], [0.447, 0.46], [0.685, 0.176], [0.546, 0.522], [0.755, 0.874], [0.933, 0.55]];
EVIDENCE.push({
  id: "ezana",
  from: EZ0,
  to: EZ1,
  tags: ["ARCHAEOLOGY"],
  title: "EZANA'S GOLD COINS",
  source: "Before: the crescent and disc · after: the cross · c. 340",
  plates: [
    {
      file: "evidence/ezana-bm-1989-0518-41.png",
      size: [650, 650],
      from: EZ0,
      to: EZ1,
      boxes: [
        { f: EZ0, rect: [560, 90, 800, 760] },
        { f: EZX + s(0.5), dur: 26, rect: [100, 250, 500, 500] },
      ],
      focus: [0.46, 0.2],
      zoom: [1, 1.04],
      marks: [{ kind: "ring", f: cue("S13", "crescent", 1, -0.15), at: [0.46, 0.13], r: 0.12, label: "CRESCENT AND DISC", labelAt: [0.46, -0.012] }],
      credit: "British Museum 1989,0518.41, c. 300–340 · photo CC BY-SA 4.0",
    },
    {
      file: "evidence/ezana-cng-330-360.png",
      size: [1656, 852],
      from: EZX,
      to: EZ1,
      boxes: [{ f: EZX, rect: [680, 190, 1160, 640] }],
      zoom: [1, 1.03],
      marks: CNG_CROSSES.map((at, k) => ({ kind: "ring" as const, f: EZX + s(0.5) + k * 4, at, r: 0.034, ...(k === 0 ? { label: "THE CROSS · c. 330–360", labelAt: [0.5, -0.04] as [number, number] } : {}) })),
      credit: "Classical Numismatic Group, c. 330–360 · photo CC BY-SA 3.0",
    },
  ],
});
// Nicaea (shot 5, regenerated): travellers arriving at the lakeside city, after the lines converge.
// A 1.6x crop anchored at the bottom keeps a later tower and dome on the skyline out of frame.
CLIPS.push({ id: "nicaea", file: "footage/05-nicaea-v2.mp4", from: cue("S12", "creed", 1, -0.4), to: lineEnd("S12") + s(1.6), srcStart: 2.6, zoom: 1.6, origin: "50% 100%" });
SFX.push({ file: "sfx/surf", f: cue("S12", "creed", 1, -0.5), volume: 0.08 });

// Perpetua's cell (shot 4): a lamp and a hand writing, held through "You can still read it"
CLIPS.push({ id: "perpetua", file: "footage/04-perpetua.mp4", from: cue("S8", "perpetua", 1, -0.3), to: lineEnd("S8") + s(0.5), srcStart: 0.3 });
SFX.push({ file: "sfx/fire", f: cue("S8", "perpetua", 1, -0.2), volume: 0.06 });

// ---------- Chapter openings: the first seconds after each card hit hard ----------
// The chapter's first line lands as a headline (it is the chapter's hook), with an impact.
const RED = "#ff6a55";
PUNCHES.push(
  {
    from: S3 - s(0.1),
    to: cue("S3", "around", 1, 0.3),
    y: 250,
    size: 78,
    dim: 0.3,
    lines: [
      [{ text: "IT BEGINS", f: cue("S3", "it", 1, -0.05) }, { text: "WITH", f: cue("S3", "with", 1, -0.05) }],
      [{ text: "AN EXECUTION", f: cue("S3", "execution", 1, -0.1), color: RED }],
    ],
  },
  {
    from: S8 - s(0.1),
    to: cue("S8", "in", 1, 0.25),
    y: 250,
    size: 78,
    dim: 0.35,
    lines: [
      [{ text: "BEING A CHRISTIAN", f: cue("S8", "being", 1, -0.05) }],
      [
        { text: "COULD COST", f: cue("S8", "could", 1, -0.05) },
        { text: "YOUR", f: cue("S8", "your", 1, -0.05) },
        { text: "LIFE", f: cue("S8", "life", 1, -0.05), color: RED },
      ],
    ],
  },
);
// Rome burns (AD 64; Tacitus, Annals 15.38-44)
export const FIRES: Fire[] = [{ at: at("rome"), from: cue("S8", "great", 1, -0.3), to: cue("S8", "carthage", 1, -0.5) }];
SFX.push(
  { file: "sfx/boom-1", f: cue("S3", "execution", 1, -0.12), volume: 0.13 },
  { file: "sfx/boom-3", f: cue("S8", "life", 1, -0.1), volume: 0.13 },
);
// every chapter card lands on a hit
for (const ch of CHAPTERS) {
  SFX.push({ file: "sfx/rise", f: ch.card - s(0.9), volume: 0.1 }, { file: "sfx/boom-2", f: ch.card + 3, volume: 0.15 });
}

setCameraKeys(cams);
setTiltWindows(tilts);
