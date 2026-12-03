// What happens on the map, scene by scene (scene numbers = SCRIPT.md / BLUEPRINT.md). Every event is
// timed to a spoken word (cue(line, word)), so the picture follows the takes' own pace.
import { geoBounds, geoContains, geoDistance } from "d3-geo";
import paulRoute from "./paul-route.json";
import { C, LonLat, Mode, P, PAUL_COLORS, REGION, Stop, View, at } from "./data";
import { CARD_FRAMES, CHAPTERS, FPS, cue, lineEnd, lineStart, setCameraKeys, CamKey } from "./timeline";
import { TiltWindow, setTiltWindows } from "./tilt";

export type Tag = "SCRIPTURE" | "HISTORY" | "ARCHAEOLOGY";
export type IconName = "cross" | "water" | "letter" | "scroll" | "chain" | "flame" | "crown" | "house" | "coin";

export type Overlay = { region: string; color: string; from: number; to: number; fill?: number; stroke?: string; label?: string; labels?: { at: LonLat; from: number; to: number }[] };
export type Lift = { region: string; from: number; to: number; color: string; strength?: number; warm?: boolean; label?: string; labelAt?: LonLat };
export type Pt = [number, number, Mode];
export type Route = { id: string; pts: Pt[]; color: string; from: number; dur: number; to: number; style?: "solid" | "approx"; width?: number; line?: boolean; vehicle?: "group"; crack?: number[] };
// Map markers: a pin's label with an icon medallion in its theme's colour (MARK below)
export type MarkerIcon = "church" | "flame" | "crown" | "cross" | "coin" | "scroll" | "ship" | "chain" | "people" | "temple" | "sword" | "dove" | "book" | "stele" | "letter" | "water" | "walk";
export type Pin = { name: string; at: LonLat; from: number; to: number; icon?: MarkerIcon; color?: string };
// the marker colours: faith gold, persecution red, rulers violet, writings cyan, archaeology emerald, people orange
export const MARK = { faith: "#ffc93c", persecution: "#ff4a3d", ruler: "#a66bff", writing: "#22d3ff", archaeology: "#1fe39a", people: "#ff8a00" };
export type Dot = { at: LonLat; from: number; to: number; size?: number };
export type Pulse = { at: LonLat; from: number; color: string; rings?: number };
export type Arc = { a: LonLat; b: LonLat; from: number; to: number; color: string; thin?: boolean; burst?: boolean; dur?: number; vehicle?: "ship" | "walk" | "group" | "comet"; scale?: number };
export type Caption = { from: number; to: number; tags: Tag[]; title: string; source: string; icon?: IconName };
// An evidence moment (replaces the old hero cards): the real object, full screen, in one or more
// plates (museum photos in public/evidence, public domain or CC, credited on screen). size: the
// image's pixel size; fit "object" = a lit object on black, "photo" = fills the frame. focus: where
// the push-in heads (fractions of the image); marks draw on their spoken word.
export type Mark = { kind: "ring" | "box"; f: number; at: [number, number]; r?: number; rect?: [number, number, number, number]; label?: string; labelAt?: [number, number] };
export type Plate = { file: string; size: [number, number]; from: number; to: number; fit?: "object" | "photo"; anchor?: boolean; boxes?: { f: number; rect: [number, number, number, number]; dur?: number }[]; focus?: [number, number]; zoom?: [number, number]; marks?: Mark[]; credit: string };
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
const RED = "#ff6a55";
const GOLD_HOOK = "#ffc93c";
const toPts = (stops: (Stop | LonLat)[], mode: Mode = "land"): Pt[] =>
  stops.map((x) => {
    const p = typeof x === "string" ? at(x) : x;
    return [p[0], p[1], mode];
  });

// A king or an emperor named in the narration: a gold crown drops onto his city on the word and
// stays a few seconds; fall: a ruler deposed or captured (the crown tips over and greys)
export type Crown = { at: LonLat; f: number; to: number; fall?: boolean };
export const CROWNS: Crown[] = [];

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
export const ARCS: Arc[] = ACTS2.map(([word, stop]) => ({ a: at(stop), b: at("jerusalem"), from: cue("S4", word, 1, -0.1), to: lineEnd("S4") + s(0.3), color: C.gold, dur: 34, vehicle: stop === "rome" ? ("ship" as const) : ("walk" as const) }));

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
export const FIRES: Fire[] = [];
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
  line: true,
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
  { from: cue("S12", "nicaea", 1, -0.1), to: cue("S12", "creed", 1, -0.4), tags: ["HISTORY"], title: "THE COUNCIL OF NICAEA · AD 325", source: "Eusebius, Life of Constantine 3.7–8 · where each journey starts is illustrative", icon: "scroll" },
  { from: cue("S14", "380", 1, -0.2), to: lineEnd("S14") + s(0.6), tags: ["HISTORY"], title: "THEODOSIUS · AD 380", source: "Theodosian Code 16.1.2: the faith of Nicaea for all his peoples", icon: "scroll" },
);
YEARS.push(
  { f: S8, value: 112, label: "c. AD 112" },
  { f: cue("S8", "64"), value: 64, label: "AD 64", roll: true },
  { f: cue("S8", "203", 1, -0.6), value: 64, label: "AD 64" },
  { f: cue("S8", "203"), value: 203, label: "AD 203", roll: true },
  // the year lands on c. 240 as Dura-Europos comes on screen
  { f: cue("S9", "archaeologists", 1, -1.75), value: 203, label: "AD 203" },
  { f: cue("S9", "archaeologists", 1, -0.25), value: 240, label: "c. AD 240", roll: true },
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
      credit: "The house church at Dura-Europos today · Heretiq / Wikimedia Commons (CC BY-SA 2.5)",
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

// =====================================================================================================
// ---------- III · Beyond the Frontiers (376-597) ----------
// =====================================================================================================
const S15 = lineStart("S15");
const S16 = lineStart("S16");
const S17 = lineStart("S17");
const S18 = lineStart("S18");
const DANUBE: View = { lon: 26.6, lat: 45.0, radius: 4400 };
const BETHLEHEM_V: View = { lon: 35.2, lat: 31.75, radius: 7000 };
const ROME_V: View = { lon: 12.5, lat: 41.9, radius: 3800 };
const WEST_EAST: View = { lon: 17, lat: 41, radius: 1250 };
const ISLES: View = { lon: -5.2, lat: 53.6, radius: 4200 };
const WEST_EUROPE: View = { lon: 1.5, lat: 46, radius: 2100 };
cams.push(
  { f: S15 - s(2.4), v: { ...DANUBE, radius: 3600 } },
  { f: cue("S15", "many", 1, -0.3), v: DANUBE },
  { f: cue("S15", "bible", 1, 0.2), v: { ...DANUBE, lon: 26.0, radius: 4800 } },
  { f: cue("S15", "copy", 1, 0.2), v: { lon: 20, lat: 52, radius: 1500 } },
  { f: cue("S15", "sweden", 1, 0.3), v: { lon: 18, lat: 56, radius: 1700 } },
  { f: S16 + s(0.4), v: BETHLEHEM_V },
  { f: cue("S16", "405", 1, 0.6), v: { ...BETHLEHEM_V, radius: 7600 } },
  { f: cue("S16", "sacked", 1, -0.3), v: ROME_V },
  { f: cue("S16", "476", 1, -0.2), v: WEST_EAST },
  { f: cue("S16", "deposed", 1, 0.2), v: { ...WEST_EAST, lon: 12, radius: 1300 } },
  { f: lineEnd("S16") + s(0.2), v: { ...WEST_EAST, lon: 8, radius: 1350 } },
  { f: S17 + s(0.6), v: ISLES },
  { f: cue("S17", "escaped", 1, 0.4), v: { ...ISLES, lon: -5.6, radius: 4600 } },
  { f: lineEnd("S17"), v: { ...ISLES, lon: -5.0, radius: 4300 } },
  { f: S18 + s(0.6), v: WEST_EUROPE },
  { f: cue("S18", "spain", 1, 0.2), v: { lon: -2, lat: 42.5, radius: 2300 } },
  { f: cue("S18", "augustine", 1, -0.4), v: { lon: 3, lat: 47.5, radius: 1900 } },
  { f: cue("S18", "but", 1, 0.0), v: { lon: 8, lat: 47, radius: 1500 } },
  { f: cue("S18", "knew", 1, 0.2), v: { lon: 62, lat: 38, radius: 900 } },
);
tilts.push(
  { from: S15 - s(2.4), to: lineEnd("S15") - s(1.6), yaw: [-6, 5], zoom: [1.06, 1.1], pitch: 38 },
  { from: S16, to: cue("S16", "476", 1, -0.4), yaw: [5, -4], zoom: [1.08, 1.12] },
  { from: cue("S16", "476", 1, 0.2), to: lineEnd("S16"), yaw: [-5, 4], zoom: [1.04, 1.07], pitch: 32 },
  { from: S17, to: lineEnd("S17") + s(0.4), yaw: [-6, 6], zoom: [1.08, 1.12] },
  { from: S18 + s(0.4), to: cue("S18", "but", 1, 0.2), yaw: [5, -5], zoom: [1.05, 1.08], pitch: 34 },
);
LIFTS.push(
  { region: "Goths", color: "#b07bff", from: cue("S15", "many", 1, -0.4), to: lineEnd("S15") - s(1.2), label: "THE GOTHS", labelAt: [26.8, 46.6] },
  { region: "Ireland", color: "#1fe39a", from: cue("S17", "ireland", 1, -0.3), to: lineEnd("S17") + s(0.3), label: "IRELAND", labelAt: [-8.0, 53.0] },
  { region: "Francia", color: "#a66bff", from: cue("S18", "clovis", 1, -0.2), to: cue("S18", "visigoths", 1, -0.2), label: "THE FRANKS", labelAt: [2.0, 47.6] },
  { region: "Iberia", color: "#ff8a00", from: cue("S18", "visigoths", 1, -0.1), to: cue("S18", "597", 1, -0.1), label: "VISIGOTHIC SPAIN", labelAt: [-4.0, 40.3] },
);
OVERLAYS.push(
  { region: "RomanWest", color: C.rome, from: cue("S16", "476", 1, -0.5), to: cue("S16", "deposed", 1, 0.9), fill: 0.22, label: "WEST", labels: [{ at: [5.0, 45.5], from: cue("S16", "476", 1, -0.2), to: cue("S16", "deposed", 1, 0.4) }] },
  { region: "RomanEast", color: "#a66bff", stroke: "#e0ccff", from: cue("S16", "476", 1, -0.5), to: lineEnd("S16") + s(0.6), fill: 0.2, label: "EAST", labels: [{ at: [31.5, 39.3], from: cue("S16", "476", 1, -0.2), to: lineEnd("S16") }] },
);
// The Goths cross (376): three arrows over the lower Danube
ARCS.push(
  ...([[[28.4, 45.7], [27.6, 43.6]], [[26.8, 45.4], [26.2, 43.4]], [[29.4, 45.9], [28.6, 43.9]], [[25.4, 45.2], [24.9, 43.3]]] as [LonLat, LonLat][]).map(([a, b], i) => ({
    a,
    b,
    from: S15 + s(0.3) + i * 4,
    to: lineEnd("S15") - s(1.4),
    color: "#ffb020",
    dur: 30,
    vehicle: "group" as const,
    scale: 0.8,
  })),
);
// Augustine's mission, Rome to Kent (597), by land through Gaul
ROUTES.push({ id: "augustine", pts: toPts(["rome", [8.9, 44.4], [4.8, 43.9], [4.8, 45.8], [2.35, 48.85], [1.85, 50.95], "canterbury"]), color: C.gold, from: cue("S18", "597", 1, -0.2), dur: s(2.6), to: cue("S18", "but", 1, 0.6) });
// Patrick: taken from Britain to Ireland; he escaped (the Confessio gives no route); went back
ROUTES.push(
  { id: "patrick-taken", pts: toPts(["britain", [-6.1, 54.4]], "sea"), color: MARK.persecution, from: cue("S17", "kidnapped", 1, -0.2), dur: s(1.4), to: cue("S17", "back", 1, -0.4) },
  { id: "patrick-escape", pts: toPts([[-6.6, 54.1], [-4.5, 53.0]], "sea"), color: "#ffffff", from: cue("S17", "escaped", 1, -0.1), dur: s(1.0), to: cue("S17", "back", 1, -0.4), style: "approx" },
  { id: "patrick-back", pts: toPts(["britain", [-6.0, 54.25]], "sea"), color: C.gold, from: cue("S17", "back", 1, -0.2), dur: s(1.2), to: lineEnd("S17") + s(0.3), width: 1.3 },
);
PINS.push(
  { name: "ULFILAS · GOTHIC BIBLE", icon: "book", color: MARK.writing, at: at("nicopolis"), from: cue("S15", "ulfilas", 1, -0.2), to: cue("S15", "copy", 1, 0.0) },
  { name: "UPPSALA · CODEX ARGENTEUS", icon: "book", color: MARK.archaeology, at: at("uppsala"), from: cue("S15", "sweden", 1, -0.3), to: lineEnd("S15") + s(0.6) },
  { name: "BETHLEHEM · JEROME", icon: "scroll", color: MARK.writing, at: at("bethlehem"), from: cue("S16", "jerome", 1, -0.2), to: cue("S16", "five", 1, 0.2) },
  { name: "ROME · 410", icon: "flame", color: MARK.persecution, at: at("rome"), from: cue("S16", "sacked", 1, -0.1), to: cue("S16", "476", 1, -0.3) },
  { name: "RAVENNA · 476", icon: "crown", color: MARK.ruler, at: at("ravenna"), from: cue("S16", "deposed", 1, -0.4), to: lineEnd("S16") - s(1.0) },
  { name: "BRITAIN", icon: "people", color: MARK.people, at: at("britain"), from: cue("S17", "patrick", 1, -0.2), to: cue("S17", "back", 1, -0.4) },
  { name: "ENSLAVED IN IRELAND", icon: "chain", color: MARK.persecution, at: [-6.6, 54.4], from: cue("S17", "enslaved", 1, -0.1), to: cue("S17", "back", 1, -0.4) },
  { name: "PATRICK'S RETURN", icon: "cross", color: MARK.faith, at: [-6.4, 54.3], from: cue("S17", "we", 1, -0.3), to: lineEnd("S17") + s(0.3) },
  { name: "REIMS · c. 500", icon: "crown", color: MARK.ruler, at: at("reims"), from: cue("S18", "franks", 1, -0.2), to: cue("S18", "visigoths", 1, -0.2) },
  { name: "TOLEDO · 589", icon: "crown", color: MARK.ruler, at: at("toledo"), from: cue("S18", "589", 1, -0.3), to: cue("S18", "597", 1, -0.1) },
  { name: "CANTERBURY · 597", icon: "church", color: MARK.faith, at: at("canterbury"), from: cue("S18", "kent", 1, -0.3), to: cue("S18", "but", 1, 0.6) },
);
PULSES.push(
  { at: at("rome"), from: cue("S16", "sacked"), color: C.rome, rings: 2 },
  { at: at("canterbury"), from: cue("S18", "kent"), color: C.gold, rings: 2 },
);
FIRES.push({ at: at("rome"), from: cue("S16", "sacked", 1, -0.2), to: cue("S16", "476", 1, -0.3) });
// "The faith did not": churches stay lit across the fallen West
DOTS.push(...scatter("RomanWest", 70, 41).map((p, i) => ({ at: p, from: cue("S16", "faith", 1, -0.3) + Math.round(i * 0.4), to: lineEnd("S16") + s(1.2), size: 3.4 })));
PUNCHES.push(
  {
    from: S15 - s(0.1),
    to: cue("S15", "but", 1, -0.1),
    y: 250,
    size: 72,
    dim: 0.25,
    lines: [
      [{ text: "IN 376", f: cue("S15", "in", 1, -0.05), color: GOLD_HOOK }],
      [{ text: "THE GOTHS CROSSED", f: cue("S15", "gods", 1, -0.05) }, { text: "THE DANUBE", f: cue("S15", "danube", 1, -0.05) }],
    ],
  },
  {
    from: cue("S16", "first", 1, -0.1),
    to: lineEnd("S16") + s(1.2),
    y: 250,
    size: 78,
    dim: 0.3,
    lines: [
      [{ text: "THE EMPIRE FELL.", f: cue("S16", "empire", 1, -0.15), color: RED }],
      [{ text: "THE FAITH DID NOT.", f: cue("S16", "faith", 1, -0.1), color: GOLD_HOOK }],
    ],
  },
);
CAPTIONS.push(
  { from: cue("S15", "bishop", 1, -0.2), to: lineEnd("S15") + s(0.4), tags: ["HISTORY", "ARCHAEOLOGY"], title: "ULFILAS' GOTHIC BIBLE", source: "Philostorgius 2.5 · a copy in silver ink on purple: the Codex Argenteus, Uppsala", icon: "scroll" },
  { from: cue("S16", "jerome", 1, -0.1), to: cue("S16", "five", 1, 0.1), tags: ["HISTORY"], title: "JEROME'S VULGATE · c. 405", source: "the Bible in Latin, finished in Bethlehem (his prefaces)", icon: "scroll" },
  { from: cue("S16", "476", 1, -0.1), to: cue("S16", "first", 1, -0.3), tags: ["HISTORY"], title: "THE WEST FALLS · 410 · 476", source: "Rome sacked by the Goths, 410 · Romulus Augustulus deposed, 476 · the empire divided since 395", icon: "crown" },
  { from: cue("S17", "we", 1, -0.2), to: lineEnd("S17") + s(0.4), tags: ["HISTORY"], title: "PATRICK'S CONFESSIO", source: "his own account: taken at sixteen, escaped, came back (Confessio 1, 17, 23)", icon: "letter" },
  { from: cue("S18", "clovis", 1, -0.1), to: cue("S18", "visigoths", 1, -0.3), tags: ["HISTORY"], title: "CLOVIS, KING OF THE FRANKS · c. 500", source: "baptised at Reims (Avitus of Vienne's letter to him)", icon: "crown" },
  { from: cue("S18", "visigoths", 1, -0.1), to: cue("S18", "597", 1, -0.3), tags: ["HISTORY"], title: "THE VISIGOTHS · 589", source: "Third Council of Toledo: King Reccared's kingdom becomes Catholic", icon: "crown" },
  { from: cue("S18", "597", 1, -0.1), to: cue("S18", "but", 1, 0.2), tags: ["HISTORY"], title: "AUGUSTINE IN KENT · 597", source: "Gregory the Great's letters · Bede, Ecclesiastical History 1.25–26", icon: "cross" },
);
CLIPS.push(
  // the Danube crossing (shot 6), as the year is said
  { id: "danube", file: "footage/06-danube.mp4", from: S15 - s(0.3), to: cue("S15", "many", 1, -0.4), srcStart: 0.4 },
  // Patrick's return (shot 7): the former slave goes back; pays off the cold open's teaser
  { id: "patrick", file: "footage/07-patrick.mp4", from: cue("S17", "back", 1, -0.4), to: cue("S17", "we", 1, -0.3), srcStart: 0.6 },
);
YEARS.push(
  { f: S15 - s(1.6), value: 380, label: "AD 380" },
  { f: S15 + s(0.4), value: 376, label: "AD 376", roll: true },
  { f: cue("S16", "405", 1, -0.6), value: 376, label: "AD 376" },
  { f: cue("S16", "405"), value: 405, label: "c. AD 405", roll: true },
  { f: cue("S16", "sacked", 1, -0.6), value: 405, label: "c. AD 405" },
  { f: cue("S16", "sacked"), value: 410, label: "AD 410", roll: true },
  { f: cue("S16", "476", 1, -0.6), value: 410, label: "AD 410" },
  { f: cue("S16", "476"), value: 476, label: "AD 476", roll: true },
  { f: cue("S17", "patrick", 1, -0.6), value: 476, label: "AD 476" },
  { f: cue("S17", "patrick"), value: 450, label: "5TH CENTURY", roll: true },
  { f: cue("S18", "500", 1, -0.6), value: 450, label: "5TH CENTURY" },
  { f: cue("S18", "500"), value: 500, label: "c. AD 500", roll: true },
  { f: cue("S18", "589", 1, -0.6), value: 500, label: "c. AD 500" },
  { f: cue("S18", "589"), value: 589, label: "AD 589", roll: true },
  { f: cue("S18", "597", 1, -0.6), value: 589, label: "AD 589" },
  { f: cue("S18", "597"), value: 597, label: "AD 597", roll: true },
);
SFX.push(
  { file: "sfx/boom-3", f: cue("S15", "danube", 1, -0.1), volume: 0.12 },
  { file: "sfx/flight-2", f: cue("S15", "copy", 1, -0.6), volume: 0.12 },
  { file: "sfx/flight-3", f: S16 - s(0.4), volume: 0.13 },
  { file: "sfx/fire", f: cue("S16", "sacked", 1, -0.3), volume: 0.1 },
  { file: "sfx/flight-1", f: cue("S16", "476", 1, -0.9), volume: 0.12 },
  { file: "sfx/boom-1", f: cue("S16", "fell", 1, -0.1), volume: 0.13 },
  { file: "sfx/light-swell", f: cue("S16", "faith", 1, -0.5), volume: 0.13 },
  { file: "sfx/flight-4", f: S17 - s(0.3), volume: 0.13 },
  { file: "sfx/surf", f: cue("S17", "back", 1, -0.4), volume: 0.2 },
  { file: "sfx/flight-2", f: S18 - s(0.2), volume: 0.12 },
  { file: "sfx/bloom-minor", f: cue("S18", "kent", 1, -0.1), volume: 0.12 },
  { file: "sfx/rise", f: cue("S18", "but", 1, 0.2), volume: 0.13 },
  { file: "sfx/dive-whoosh", f: cue("S18", "much", 1, -0.4), volume: 0.16 },
);

// =====================================================================================================
// ---------- IV · Crescent, Crown and Cross (635-1453) ----------
// =====================================================================================================
const S19 = lineStart("S19");
const S20 = lineStart("S20");
const S21 = lineStart("S21");
const S22 = lineStart("S22");
const S23 = lineStart("S23");
const S24 = lineStart("S24");
const S25 = lineStart("S25");
const SILK: View = { lon: 82, lat: 36, radius: 1250 };
const EURASIA: View = { lon: 62, lat: 46, radius: 700 };
const MENA: View = { lon: 22, lat: 30, radius: 1050 };
const FRANKS_V: View = { lon: 8, lat: 49, radius: 2700 };
const CONST_V: View = { lon: 28.97, lat: 41.0, radius: 9000 };
cams.push(
  { f: S19 - s(2.0), v: { lon: 75, lat: 37, radius: 1100 } },
  { f: cue("S19", "carved", 1, -0.2), v: { lon: 108.9, lat: 34.3, radius: 2600 } },
  { f: cue("S19", "alopin", 1, -0.3), v: SILK },
  { f: cue("S19", "635", 1, 0.2), v: { ...SILK, lon: 92 } },
  { f: cue("S19", "christianity", 1, -0.2), v: EURASIA },
  { f: lineEnd("S19") + s(0.3), v: { ...EURASIA, lon: 60, radius: 680 } },
  { f: S20 + s(0.6), v: MENA },
  { f: cue("S20", "spain", 1, 0.2), v: { ...MENA, lon: 12, radius: 1000 } },
  { f: cue("S20", "jerusalem", 1, -0.2), v: { lon: 35.5, lat: 32.5, radius: 3200 } },
  { f: cue("S20", "remained", 1, -0.2), v: { lon: 33, lat: 30.5, radius: 2000 } },
  { f: lineEnd("S20") + s(0.3), v: { lon: 33.5, lat: 31.0, radius: 2100 } },
  { f: S21 + s(0.4), v: FRANKS_V },
  { f: cue("S21", "800", 1, -0.4), v: { lon: 11, lat: 44.5, radius: 2600 } },
  { f: cue("S21", "saxons", 1, -0.6), v: { lon: 9, lat: 52, radius: 3800 } },
  { f: lineEnd("S21"), v: { lon: 9.4, lat: 52.2, radius: 4100 } },
  { f: cue("S22", "north", 1, -0.4), v: { lon: 14, lat: 56, radius: 1700 } },
  { f: cue("S22", "denmark", 1, -0.3), v: { lon: 9.8, lat: 56.0, radius: 4400 } },
  { f: cue("S22", "poland", 1, -0.4), v: { lon: 18.5, lat: 52.2, radius: 3800 } },
  { f: cue("S22", "kiev", 1, -0.5), v: { lon: 30.5, lat: 51.5, radius: 3200 } },
  { f: cue("S22", "icelands", 1, -0.8), v: { lon: -19, lat: 64.8, radius: 4300 } },
  { f: lineEnd("S22") + s(0.2), v: { lon: -19.5, lat: 64.8, radius: 4600 } },
  { f: S23 + s(0.6), v: { lon: 21, lat: 46, radius: 1450 } },
  { f: lineEnd("S23"), v: { lon: 24, lat: 47, radius: 1400 } },
  { f: S24 + s(0.4), v: { lon: 22, lat: 41, radius: 1500 } },
  { f: cue("S24", "jerusalem", 1, 0.0), v: { lon: 35.5, lat: 33.5, radius: 3300 } },
  { f: lineEnd("S24"), v: { lon: 36, lat: 34, radius: 3500 } },
  { f: S25 + s(0.4), v: CONST_V },
  { f: cue("S25", "one", 1, -0.3), v: { ...CONST_V, radius: 9800 } },
  { f: cue("S25", "another", 1, 0.0), v: { lon: 5, lat: 38, radius: 1300 } },
  { f: lineEnd("S25") + s(0.6), v: { lon: -22, lat: 33, radius: 1000 } },
);
tilts.push(
  { from: cue("S19", "carved", 1, -0.3), to: lineEnd("S19") - s(4.6), yaw: [-6, 5], zoom: [1.04, 1.08], pitch: 34 },
  { from: S20, to: lineEnd("S20") + s(0.3), yaw: [5, -5], zoom: [1.04, 1.07], pitch: 32 },
  { from: S21, to: lineEnd("S21") + s(0.3), yaw: [-5, 5], zoom: [1.06, 1.1] },
  { from: cue("S22", "denmark", 1, -0.4), to: lineEnd("S22") + s(0.2), yaw: [6, -5], zoom: [1.06, 1.1] },
  { from: S23 + s(0.2), to: lineEnd("S23") + s(0.2), yaw: [-5, 5], zoom: [1.04, 1.07], pitch: 32 },
  { from: S24, to: lineEnd("S24") + s(0.2), yaw: [5, -4], zoom: [1.05, 1.09], pitch: 36 },
  { from: S25 + s(0.2), to: cue("S25", "another", 1, -0.4), yaw: [-7, 6], zoom: [1.1, 1.14] },
);
OVERLAYS.push(
  { region: "Tang", color: C.gold, stroke: "#ffe6a0", from: cue("S19", "tang", 1, -0.3), to: cue("S19", "christianity", 1, 0.4), fill: 0.18, label: "TANG CHINA · APPROXIMATE", labels: [{ at: [106, 30], from: cue("S19", "tang", 1, 0.0), to: cue("S19", "christianity", 1, 0.0) }] },
  { region: "Islam644", color: "#2fd08a", stroke: "#b8ffd9", from: cue("S20", "634", 1, -0.4), to: cue("S20", "720", 1, 0.4), fill: 0.22, label: "MUSLIM RULE · c. 644" , labels: [{ at: [40, 26], from: cue("S20", "634", 1, 0.0), to: cue("S20", "720", 1, 0.0) }] },
  { region: "Islam720", color: "#2fd08a", stroke: "#b8ffd9", from: cue("S20", "720", 1, -0.2), to: lineEnd("S20") + s(0.6), fill: 0.22, label: "MUSLIM RULE · c. 720 · APPROXIMATE", labels: [{ at: [10, 31], from: cue("S20", "720", 1, 0.2), to: cue("S20", "jerusalem", 1, -0.4) }] },
  { region: "Carolingian", color: "#a66bff", stroke: "#e0ccff", from: cue("S21", "charlemagne", 1, -0.3), to: lineEnd("S21") + s(0.4), fill: 0.22, label: "CHARLEMAGNE'S EMPIRE · APPROXIMATE", labels: [{ at: [4.0, 46.5], from: cue("S21", "crowned", 1, 0.0), to: cue("S21", "sword", 1, 0.0) }] },
  { region: "Latin1054", color: C.gold, stroke: "#ffe6a0", from: cue("S23", "catholic", 1, -0.3), to: lineEnd("S23") + s(0.6), fill: 0.26, label: "CATHOLIC WEST", labels: [{ at: [6, 48.5], from: cue("S23", "catholic", 1, 0.0), to: lineEnd("S23") + s(0.4) }] },
  { region: "Greek1054", color: "#a66bff", stroke: "#e0ccff", from: cue("S23", "orthodox", 1, -0.3), to: lineEnd("S23") + s(0.6), fill: 0.26, label: "ORTHODOX EAST", labels: [{ at: [33, 39.2], from: cue("S23", "orthodox", 1, 0.0), to: lineEnd("S23") + s(0.4) }] },
  { region: "Crusader", color: "#ff8a6e", stroke: "#ffd0c4", from: cue("S24", "their", 1, -0.3), to: lineEnd("S24") + s(0.6), fill: 0.3, label: "CRUSADER STATES · 1099–1291", labels: [{ at: [39.6, 36.6], from: cue("S24", "kingdoms", 1, 0.0), to: lineEnd("S24") + s(0.4) }] },
);
LIFTS.push(
  { region: "Saxony", color: "#ff4a3d", from: cue("S21", "saxons", 1, -0.3), to: lineEnd("S21") + s(0.4), label: "SAXONY", labelAt: [9.2, 52.6] },
  { region: "Denmark", color: "#a66bff", from: cue("S22", "denmark", 1, -0.2), to: cue("S22", "poland", 1, -0.3), label: "DENMARK", labelAt: [9.0, 56.3] },
  { region: "Poland", color: "#ff8a00", from: cue("S22", "poland", 1, -0.2), to: cue("S22", "kiev", 1, -0.4), label: "POLAND", labelAt: [19.2, 51.4] },
  { region: "Rus", color: "#22d3ff", from: cue("S22", "kiev", 1, -0.3), to: cue("S22", "around", 1, -0.2), label: "KYIVAN RUS'", labelAt: [31.0, 53.6] },
  { region: "Iceland", color: "#1fe39a", from: cue("S22", "icelands", 1, -0.4), to: lineEnd("S22") + s(0.4), label: "ICELAND", labelAt: [-18.3, 65.2] },
);
// Alopen's road (illustrative: the Silk Road through Persia and Central Asia to Chang'an)
ROUTES.push(
  { id: "alopen", pts: toPts(["ctesiphon", [51.4, 35.7], "merv", "samarkand", [75.99, 39.47], [87.6, 43.8], [94.7, 40.1], [103.8, 36.06], "xian"]), color: C.gold, from: cue("S19", "alopin", 1, -0.1), dur: s(2.6), to: cue("S19", "christianity", 1, 0.6) },
  // the First Crusade (1096-1099): Clermont to Constantinople, Antioch and Jerusalem
  { id: "crusade", vehicle: "group", pts: toPts(["clermont", [7.3, 47.6], [16.4, 48.2], [20.5, 44.8], "constantinople", [32.9, 39.9], "antioch", "jerusalem"]), color: "#ff8a6e", from: S24 - s(0.2), dur: s(2.6), to: lineEnd("S24") + s(0.4) },
  // 1054: the church breaks in two (a crack down the old seam)
  { id: "schism", line: true, crack: [cue("S23", "excommunicated", 1, -0.05)], pts: [[19.4, 50.0, "land"], [19.4, 45.1, "land"], [19.3, 44.0, "land"], [19.5, 42.6, "land"], [19.6, 41.8, "sea"], [18.8, 39.6, "sea"], [19.2, 33.5, "sea"]], color: "#ffffff", from: cue("S23", "broke", 1, -0.2), dur: s(1.2), to: lineEnd("S23") + s(0.4), style: "approx" },
);
// Church of the East: congregations along the road (illustrative)
DOTS.push(...([[44.6, 33.1], [48.5, 34.8], [51.4, 35.7], [56.0, 36.4], [61.8, 37.7], [64.4, 39.8], [67.0, 39.6], [72.0, 40.6], [76.0, 39.5], [80.3, 41.2], [87.6, 43.8], [89.2, 42.9], [94.7, 40.1], [100.8, 37.0], [103.8, 36.1]] as LonLat[]).map((p, i) => ({ at: p, from: cue("S19", "scriptures", 1, -0.4) + i * 2, to: cue("S19", "christianity", 1, 0.6), size: 5 })));
// Christians remain in Egypt and Syria
DOTS.push(...scatter("Islam644", 80, 23).filter((p) => (p[0] > 29 && p[0] < 34 && p[1] < 31.5 && p[1] > 24) || (p[0] > 35 && p[0] < 41 && p[1] > 32 && p[1] < 37.5)).map((p, i) => ({ at: p, from: cue("S20", "remained", 1, -0.3) + i, to: lineEnd("S20") + s(0.6), size: 4 })));
DOTS.push(...([[31.0, 30.6], [31.4, 30.0], [30.9, 29.3], [31.2, 28.1], [31.6, 27.2], [32.7, 26.0], [32.9, 24.5], [29.9, 31.1], [31.8, 31.0], [36.3, 33.5], [36.7, 34.7], [37.1, 36.2], [36.2, 36.2], [38.3, 35.9], [35.5, 33.9], [36.6, 32.6]] as LonLat[]).map((p, i) => ({ at: p, from: cue("S20", "majority", 1, -0.6) + i * 2, to: lineEnd("S20") + s(0.6), size: 6 })));
PINS.push(
  { name: "CHANG'AN · 635", icon: "cross", color: MARK.faith, at: at("xian"), from: cue("S19", "635", 1, -0.3), to: lineEnd("S19") + s(0.3) },
  { name: "BIRKA, SWEDEN · 829", icon: "ship", color: MARK.people, at: at("birka"), from: cue("S19", "sweden", 1, -0.4), to: lineEnd("S19") + s(0.3) },
  { name: "ARABIA", icon: "people", color: "#2fd08a", at: at("medina"), from: cue("S20", "arabia", 1, -0.3), to: cue("S20", "720", 1, 0.0) },
  { name: "JERUSALEM · 637/638", icon: "cross", color: MARK.faith, at: at("jerusalem"), from: cue("S20", "jerusalem", 1, -0.1), to: cue("S20", "christians", 1, -0.1) },
  { name: "ROME · 800", icon: "crown", color: MARK.ruler, at: at("rome"), from: cue("S21", "crowned", 1, -0.2), to: cue("S21", "sword", 1, -0.4) },
  { name: "THE SAXON WARS", icon: "sword", color: MARK.persecution, at: at("paderborn"), from: cue("S21", "saxons", 1, -0.2), to: lineEnd("S21") + s(0.3) },
  { name: "JELLING", icon: "stele", color: MARK.archaeology, at: at("jelling"), from: cue("S22", "runestone", 1, -0.2), to: cue("S22", "poland", 1, -0.3) },
  { name: "GNIEZNO · 966", icon: "crown", color: MARK.ruler, at: at("gniezno"), from: cue("S22", "966", 1, -0.4), to: cue("S22", "kiev", 1, -0.4) },
  { name: "KYIV · 988", icon: "crown", color: MARK.ruler, at: at("kyiv"), from: cue("S22", "988", 1, -0.4), to: cue("S22", "around", 1, -0.2) },
  { name: "THE ALTHING · c. 1000", icon: "people", color: MARK.people, at: at("iceland"), from: cue("S22", "assembly", 1, -0.3), to: lineEnd("S22") + s(0.4) },
  { name: "ROME · THE POPE", icon: "temple", color: MARK.faith, at: at("rome"), from: cue("S23", "pope", 1, -0.2), to: lineEnd("S23") + s(0.4) },
  { name: "CONSTANTINOPLE · THE PATRIARCH", icon: "temple", color: MARK.ruler, at: at("constantinople"), from: cue("S23", "patriarch", 1, -0.2), to: lineEnd("S23") + s(0.4) },
  { name: "JERUSALEM · 1099", icon: "sword", color: MARK.persecution, at: at("jerusalem"), from: cue("S24", "took", 1, -0.2), to: lineEnd("S24") + s(0.3) },
  { name: "CONSTANTINOPLE · 1453", icon: "flame", color: MARK.persecution, at: at("constantinople"), from: cue("S25", "1453", 1, -0.3), to: cue("S25", "another", 1, 0.0) },
);
PULSES.push(
  { at: at("xian"), from: cue("S19", "635"), color: C.gold, rings: 2 },
  { at: at("jerusalem"), from: cue("S20", "surrendered"), color: "#2fd08a", rings: 1 },
  { at: at("constantinople"), from: cue("S25", "broke"), color: C.rome, rings: 3 },
);
ARCS.push({ a: at("xian"), b: at("birka"), from: cue("S19", "two", 1, -0.2), to: lineEnd("S19") + s(0.3), color: C.gold, dur: 34, vehicle: "comet" });
MAP_PILLS.push(
  { from: cue("S19", "centuries", 1, -0.1), to: lineEnd("S19") + s(0.3), text: "635 · 829", sub: "CHINA BEFORE SWEDEN", at: [62, 56] },
  { from: cue("S24", "200", 1, -0.3), to: lineEnd("S24") + s(0.3), text: "LESS THAN 200 YEARS", sub: "1099–1291", at: [38.8, 31.2] },
);
PUNCHES.push(
  {
    from: S19 - s(0.1),
    to: cue("S19", "carved", 1, -0.3),
    y: 250,
    size: 70,
    dim: 0.2,
    lines: [
      [{ text: "A STONE SLAB", f: cue("S19", "stone", 1, -0.05) }],
      [{ text: "DUG UP IN", f: cue("S19", "dug", 1, -0.05) }, { text: "CHINA", f: cue("S19", "china", 1, -0.05), color: GOLD_HOOK }],
    ],
  },
  {
    from: S22 - s(0.1),
    to: cue("S22", "north", 1, -0.3),
    y: 250,
    size: 64,
    dim: 0.25,
    lines: [
      [{ text: "HOW DO YOU CONVERT", f: cue("S22", "how", 1, -0.05) }],
      [{ text: "A WHOLE", f: cue("S22", "whole", 1, -0.05) }, { text: "KINGDOM?", f: cue("S22", "kingdom", 1, -0.05), color: GOLD_HOOK }],
    ],
  },
  {
    from: S23 - s(0.1),
    to: cue("S23", "in", 1, 0.2),
    y: 250,
    size: 70,
    dim: 0.25,
    lines: [[{ text: "THE CHURCH ITSELF", f: cue("S23", "church", 1, -0.05) }], [{ text: "BROKE IN TWO", f: cue("S23", "broke", 1, -0.05), color: RED }]],
  },
  {
    from: S25 - s(0.1),
    to: cue("S25", "on", 1, 0.1),
    y: 250,
    size: 78,
    dim: 0.35,
    lines: [[{ text: "AND THEN,", f: cue("S25", "and", 1, -0.05) }], [{ text: "THE UNTHINKABLE", f: cue("S25", "unthinkable", 1, -0.05), color: RED }]],
  },
);
CAPTIONS.push(
  { from: cue("S19", "carved", 1, -0.1), to: cue("S19", "christianity", 1, -0.3), tags: ["HISTORY", "ARCHAEOLOGY"], title: "THE XI'AN STELE · 781", source: "2.79 m tall, found in the 1620s: Alopen reached the Tang court in 635", icon: "scroll" },
  { from: cue("S20", "between", 1, -0.1), to: cue("S20", "christians", 1, -0.3), tags: ["HISTORY"], title: "THE ARAB CONQUESTS · 634–720", source: "Syria, Egypt, North Africa, most of Spain · Jerusalem surrenders 637/638", icon: "crown" },
  { from: cue("S20", "christians", 1, -0.2), to: lineEnd("S20") + s(0.4), tags: ["HISTORY"], title: "CHRISTIANS UNDER MUSLIM RULE", source: "protected but taxed · still the majority in Egypt and Syria for centuries", icon: "coin" },
  { from: cue("S21", "crowned", 1, -0.1), to: cue("S21", "saxons", 1, -0.4), tags: ["HISTORY"], title: "CHARLEMAGNE, EMPEROR · 800", source: "crowned in Rome on Christmas Day (Royal Frankish Annals)", icon: "crown" },
  { from: cue("S21", "saxons", 1, -0.2), to: lineEnd("S21") + s(0.4), tags: ["HISTORY"], title: "THE SAXON WARS", source: "Capitulatio de partibus Saxoniae: refusing baptism punishable by death", icon: "flame" },
  { from: cue("S22", "runestone", 1, -0.2), to: cue("S22", "poland", 1, -0.4), tags: ["HISTORY", "ARCHAEOLOGY"], title: "THE JELLING STONE · c. 965", source: "Harald \"made the Danes Christian\": the runes still say so", icon: "scroll" },
  { from: cue("S22", "poland", 1, -0.2), to: lineEnd("S22") + s(0.4), tags: ["HISTORY"], title: "KINGS AND ASSEMBLIES", source: "Poland 966 · Kyiv 988 · Iceland's Althing, c. 1000 (Ari, Íslendingabók)", icon: "crown" },
  { from: cue("S23", "1054", 1, -0.2), to: lineEnd("S23") + s(0.4), tags: ["HISTORY"], title: "THE GREAT SCHISM · 1054", source: "Pope's envoys and the Patriarch excommunicate each other, July 1054", icon: "scroll" },
  { from: cue("S24", "1099", 1, -0.2), to: lineEnd("S24") + s(0.4), tags: ["HISTORY"], title: "THE FIRST CRUSADE · 1099", source: "Jerusalem taken, many Muslims and Jews killed · Acre falls, 1291", icon: "flame" },
  { from: cue("S25", "hagia", 1, -0.3), to: cue("S25", "one", 1, -0.2), tags: ["HISTORY"], title: "HAGIA SOPHIA · 537–1453", source: "the largest church in the world for 900+ years (until Seville, 1520) · a mosque from June 1453", icon: "cross" },
);
CLIPS.push(
  // the stone in the earth (shot 8): pays off the cold open's teaser
  { id: "xian", file: "footage/08-xian-stele.mp4", from: S19 - s(0.3), to: cue("S19", "carved", 1, -0.35), srcStart: 0.3 },
  // Constantinople, 1453 (shots 9a, regenerated, and 9b, cropped past its later minarets)
  { id: "walls", file: "footage/09a-constantinople-v2.mp4", from: cue("S25", "ottoman", 1, -0.3), to: cue("S25", "for", 1, -0.2), srcStart: 1.0 },
  { id: "hagia", file: "footage/09b-hagia-sophia.mp4", from: cue("S25", "hagia", 1, -0.5), to: cue("S25", "one", 1, -0.2), srcStart: 0.5, zoom: 1.4 },
);
YEARS.push(
  { f: S19 - s(1.6), value: 597, label: "AD 597" },
  { f: S19 + s(0.2), value: 1625, label: "1620s", roll: true },
  { f: cue("S19", "781", 1, -0.6), value: 1625, label: "1620s" },
  { f: cue("S19", "781"), value: 781, label: "AD 781", roll: true },
  { f: cue("S19", "635", 1, -0.6), value: 781, label: "AD 781" },
  { f: cue("S19", "635"), value: 635, label: "AD 635", roll: true },
  { f: cue("S20", "634", 1, -0.6), value: 635, label: "AD 635" },
  { f: cue("S20", "634"), value: 634, label: "AD 634", roll: true },
  { f: cue("S20", "720", 1, -0.6), value: 634, label: "AD 634" },
  { f: cue("S20", "720"), value: 720, label: "AD 720", roll: true },
  { f: cue("S20", "637", 1, -0.6), value: 720, label: "AD 720" },
  { f: cue("S20", "637"), value: 637, label: "AD 637/638", roll: true },
  { f: cue("S21", "800", 1, -0.6), value: 637, label: "AD 637/638" },
  { f: cue("S21", "800"), value: 800, label: "AD 800", roll: true },
  { f: cue("S22", "runestone", 1, -0.6), value: 800, label: "AD 800" },
  { f: cue("S22", "runestone"), value: 965, label: "c. 965", roll: true },
  { f: cue("S22", "966", 1, -0.6), value: 965, label: "c. 965" },
  { f: cue("S22", "966"), value: 966, label: "966" },
  { f: cue("S22", "988", 1, -0.6), value: 966, label: "966" },
  { f: cue("S22", "988"), value: 988, label: "988", roll: true },
  { f: cue("S22", "1000", 1, -0.6), value: 988, label: "988" },
  { f: cue("S22", "1000"), value: 1000, label: "c. 1000", roll: true },
  { f: cue("S23", "1054", 1, -0.6), value: 1000, label: "c. 1000" },
  { f: cue("S23", "1054"), value: 1054, label: "1054", roll: true },
  { f: cue("S24", "1099", 1, -0.6), value: 1054, label: "1054" },
  { f: cue("S24", "1099"), value: 1099, label: "1099", roll: true },
  { f: cue("S24", "200", 1, -0.6), value: 1099, label: "1099" },
  { f: cue("S24", "200"), value: 1291, label: "1099–1291", roll: true },
  { f: cue("S25", "1453", 1, -0.6), value: 1291, label: "1099–1291" },
  { f: cue("S25", "1453"), value: 1453, label: "1453", roll: true },
);
SFX.push(
  { file: "sfx/boom-2", f: cue("S19", "stone", 1, -0.1), volume: 0.12 },
  { file: "sfx/flight-1", f: cue("S19", "alopin", 1, -0.5), volume: 0.12 },
  { file: "sfx/bloom-minor", f: cue("S19", "635", 1, -0.1), volume: 0.12 },
  { file: "sfx/dive-whoosh", f: cue("S19", "christianity", 1, -0.6), volume: 0.15 },
  { file: "sfx/light-gong", f: cue("S19", "sweden", 1, -0.2), volume: 0.08 },
  { file: "sfx/flight-3", f: S20 - s(0.2), volume: 0.13 },
  { file: "sfx/rise", f: cue("S20", "between", 1, -0.2), volume: 0.12 },
  { file: "sfx/flight-2", f: S21 - s(0.3), volume: 0.12 },
  { file: "sfx/boom-1", f: cue("S21", "sword", 1, -0.1), volume: 0.12 },
  { file: "sfx/boom-3", f: cue("S22", "kingdom", 1, -0.1), volume: 0.11 },
  { file: "sfx/flight-4", f: cue("S22", "denmark", 1, -0.6), volume: 0.12 },
  { file: "sfx/flight-1", f: cue("S22", "poland", 1, -0.6), volume: 0.12 },
  { file: "sfx/flight-2", f: cue("S22", "kiev", 1, -0.7), volume: 0.12 },
  { file: "sfx/flight-3", f: cue("S22", "icelands", 1, -1.0), volume: 0.12 },
  { file: "sfx/boom-2", f: cue("S23", "broke", 1, -0.1), volume: 0.13 },
  { file: "sfx/flight-4", f: S24 - s(0.3), volume: 0.12 },
  { file: "sfx/boom-3", f: cue("S25", "unthinkable", 1, -0.1), volume: 0.15 },
  { file: "sfx/quake", f: cue("S25", "ottoman", 1, -0.3), volume: 0.12 },
  { file: "sfx/light-swell", f: cue("S25", "hagia", 1, -0.6), volume: 0.12 },
  { file: "sfx/dive-whoosh", f: cue("S25", "another", 1, -0.4), volume: 0.15 },
);

// =====================================================================================================
// ---------- V · New Worlds (1480s-1663) ----------
// =====================================================================================================
const S26 = lineStart("S26");
const S27 = lineStart("S27");
const S29 = lineStart("S29");
const S30 = lineStart("S30");
const S31 = lineStart("S31");
const S32 = lineStart("S32");
const KONGO_V: View = { lon: 14.2, lat: -6.2, radius: 4200 };
const ATLANTIC: View = { lon: -42, lat: 20, radius: 680 };
const SOUTH_ATL: View = { lon: -22, lat: 0, radius: 720 };
cams.push(
  { f: S26 - s(2.4), v: { lon: -8, lat: 15, radius: 900 } },
  { f: cue("S26", "congo", 1, -0.4), v: KONGO_V },
  { f: cue("S26", "wrote", 1, -0.4), v: { ...KONGO_V, radius: 4600 } },
  { f: cue("S26", "slaves", 1, 0.0), v: { lon: 0, lat: 10, radius: 1000 } },
  { f: lineEnd("S26") + s(0.3), v: { lon: -12, lat: 14, radius: 900 } },
  { f: S27 + s(0.8), v: ATLANTIC },
  { f: cue("S27", "line", 1, -0.4), v: { ...ATLANTIC, lon: -40, radius: 620 } },
  { f: lineEnd("S27") + s(0.3), v: { ...ATLANTIC, lon: -48, radius: 640 } },
  { f: cue("S28", "aztec", 1, -0.3), v: { lon: -99.1, lat: 19.4, radius: 3200 } },
  { f: cue("S28", "1532", 1, -0.2), v: { lon: -78.5, lat: -7.2, radius: 3000 } },
  { f: cue("S28", "native", 1, -0.3), v: { lon: -82, lat: 5, radius: 950 } },
  { f: cue("S28", "friar", 1, -0.3), v: { lon: -88, lat: 17, radius: 2000 } },
  { f: lineEnd("S28"), v: { lon: -86, lat: 16, radius: 1900 } },
  { f: S29 + s(0.6), v: SOUTH_ATL },
  { f: lineEnd("S29"), v: { ...SOUTH_ATL, lon: -25, radius: 700 } },
  { f: S30 + s(0.4), v: { lon: 12.65, lat: 51.87, radius: 3800 } },
  { f: cue("S30", "spread", 1, 0.0), v: { lon: 11, lat: 51, radius: 2600 } },
  { f: cue("S30", "decades", 1, -0.2), v: { lon: 10, lat: 55, radius: 1500 } },
  { f: lineEnd("S30") + s(0.3), v: { lon: 11, lat: 55, radius: 1450 } },
  { f: S31 + s(0.6), v: { lon: 75, lat: 8, radius: 620 } },
  { f: cue("S31", "japan", 1, 0.0), v: { lon: 115, lat: 20, radius: 900 } },
  { f: cue("S31", "philippines", 1, -0.3), v: { lon: 122, lat: 12, radius: 2300 } },
  { f: lineEnd("S31") + s(0.2), v: { lon: 122.5, lat: 12, radius: 2450 } },
  { f: S32 + s(0.6), v: { lon: -76, lat: 37.5, radius: 1500 } },
  { f: cue("S32", "john", 1, -0.4), v: { lon: -71.5, lat: 42.2, radius: 4200 } },
  { f: lineEnd("S32") + s(0.3), v: { lon: -71.2, lat: 42.3, radius: 4500 } },
);
tilts.push(
  { from: cue("S26", "congo", 1, -0.6), to: cue("S26", "slaves", 1, -0.2), yaw: [-6, 5], zoom: [1.06, 1.1] },
  { from: cue("S28", "aztec", 1, -0.5), to: cue("S28", "native", 1, -0.4), yaw: [5, -5], zoom: [1.06, 1.1] },
  { from: cue("S28", "friar", 1, -0.5), to: lineEnd("S28") + s(0.2), yaw: [-4, 4], zoom: [1.04, 1.07], pitch: 34 },
  { from: S30, to: lineEnd("S30") + s(0.2), yaw: [6, -5], zoom: [1.05, 1.09], pitch: 36 },
  { from: cue("S31", "philippines", 1, -0.5), to: lineEnd("S31") + s(0.2), yaw: [-5, 5], zoom: [1.05, 1.08] },
  { from: S32 + s(0.4), to: lineEnd("S32") + s(0.2), yaw: [5, -5], zoom: [1.05, 1.09], pitch: 36 },
);
LIFTS.push(
  { region: "Kongo", color: "#ff8a00", from: cue("S26", "congo", 1, -0.2), to: cue("S26", "slaves", 1, 0.2), label: "KONGO", labelAt: [14.6, -7.6] },
  { region: "Philippines", color: C.gold, from: cue("S31", "philippines", 1, -0.2), to: lineEnd("S31") + s(0.4), label: "THE PHILIPPINES", labelAt: [124.5, 8.0] },
);
OVERLAYS.push(
  { region: "Protestant", color: "#22d3ff", stroke: "#c4f4ff", from: cue("S30", "northern", 1, -0.4), to: lineEnd("S30") + s(0.8), fill: 0.26, label: "PROTESTANT · c. 1600 · APPROXIMATE", labels: [{ at: [15, 62], from: cue("S30", "protestant", 1, -0.4), to: lineEnd("S30") + s(0.6) }] },
);
// the frame Xavier's ship passes Goa (routes advance at an even speed along their length)
const XAVIER_GOA = (() => {
  const pts: LonLat[] = [at("lisbon"), [-17.5, 14.7], [5, -5], at("capetown"), [40, -20], [52, -2], at("goa"), [80, 6], at("malacca"), [114, 12], at("kagoshima")];
  const legs = pts.slice(1).map((p, k) => geoDistance(pts[k], p));
  const total = legs.reduce((a, b) => a + b, 0);
  const toGoa = legs.slice(0, 6).reduce((a, b) => a + b, 0);
  return S31 - s(0.2) + Math.round((toGoa / total) * s(3.6));
})();
ROUTES.push(
  { id: "to-kongo", pts: toPts(["lisbon", "canaries", [-17.5, 14.7], [-12, 4], [6, -2], [12.2, -6.0]], "sea"), color: C.gold, from: cue("S26", "portuguese", 1, -0.4), dur: s(1.8), to: cue("S26", "slaves", 1, 0.2) },
  { id: "columbus", pts: toPts(["palos", "canaries", [-50, 26], "sansalvador"], "sea"), color: C.gold, from: cue("S27", "1492", 1, -0.2), dur: s(2.2), to: lineEnd("S27") + s(0.4) },
  // the Tordesillas line (1494): the meridian 370 leagues west of the Cape Verde islands
  { id: "tordesillas", line: true, pts: [[-46.6, 75, "sea"], [-46.6, 40, "sea"], [-46.6, 0, "sea"], [-46.6, -40, "sea"], [-46.6, -60, "sea"]], color: "#ffffff", from: cue("S27", "line", 1, -0.2), dur: s(1.4), to: lineEnd("S27") + s(0.8), width: 1.2 },
  { id: "xavier", pts: toPts(["lisbon", [-17.5, 14.7], [5, -5], "capetown", [40, -20], [52, -2], "goa", [80, 6], "malacca", [114, 12], "kagoshima"], "sea"), color: C.gold, from: S31 - s(0.2), dur: s(3.6), to: cue("S31", "philippines", 1, 0.0) },
);
// the Atlantic slave trade: small grey ships, sober, from the African coast to the Americas (illustrative)
const SLAVE_FROM: Stop[] = ["elmina", "ouidah", "bonny", "luanda", "kongo"];
const SLAVE_TO: Stop[] = ["bahia", "recife", "rio", "jamaica", "havana", "barbados", "cartagena", "charleston"];
ARCS.push(
  ...SLAVE_FROM.flatMap((a, i) => SLAVE_TO.map((b, j) => ({ a: at(a), b: at(b), from: cue("S29", "slave", 1, -0.2) + Math.round((i * 8 + j) * 2.1), to: cue("S29", "many", 1, 0.4), color: "#d6dbe4", dur: 40, vehicle: "ship" as const, scale: 0.5 }))),
);
PINS.push(
  { name: "MBANZA KONGO · 1491", icon: "water", color: MARK.faith, at: at("kongo"), from: cue("S26", "1491", 1, -0.3), to: cue("S26", "wrote", 1, -0.4) },
  { name: "KING AFONSO'S LETTERS", icon: "letter", color: MARK.writing, at: at("kongo"), from: cue("S26", "wrote", 1, -0.3), to: cue("S26", "slaves", 1, 0.2) },
  { name: "SAN SALVADOR · 1492", icon: "ship", color: MARK.people, at: at("sansalvador"), from: cue("S27", "caribbean", 1, -0.3), to: lineEnd("S27") + s(0.4) },
  { name: "TENOCHTITLAN · 1521", icon: "sword", color: MARK.persecution, at: at("tenochtitlan"), from: cue("S28", "aztec", 1, -0.2), to: cue("S28", "1532", 1, -0.4) },
  { name: "CAJAMARCA · 1532", icon: "chain", color: MARK.persecution, at: at("cajamarca"), from: cue("S28", "1532", 1, -0.1), to: cue("S28", "native", 1, -0.2) },
  { name: "BARTOLOMÉ DE LAS CASAS", icon: "scroll", color: MARK.writing, at: at("chiapas"), from: cue("S28", "friar", 1, -0.2), to: lineEnd("S28") + s(0.3) },
  { name: "WITTENBERG · 1517", icon: "scroll", color: "#22d3ff", at: at("wittenberg"), from: cue("S30", "1517", 1, -0.3), to: cue("S30", "decades", 1, -0.2) },
  { name: "GOA · 1542", icon: "cross", color: MARK.faith, at: at("goa"), from: XAVIER_GOA, to: Math.min(XAVIER_GOA + s(1.8), cue("S31", "japan", 1, -0.3)) },
  { name: "KAGOSHIMA · 1549", icon: "cross", color: MARK.faith, at: at("kagoshima"), from: cue("S31", "japan", 1, -0.2), to: cue("S31", "philippines", 1, -0.2) },
  { name: "CEBU · 1565", icon: "crown", color: MARK.ruler, at: at("cebu"), from: cue("S31", "1565", 1, -0.3), to: lineEnd("S31") + s(0.3) },
  { name: "ST. AUGUSTINE · 1565", icon: "people", color: MARK.people, at: at("staugustine"), from: cue("S32", "spanish", 1, -0.2), to: cue("S32", "john", 1, -0.4) },
  { name: "QUEBEC · 1608", icon: "people", color: MARK.people, at: at("quebec"), from: cue("S32", "french", 1, -0.2), to: cue("S32", "john", 1, -0.4) },
  { name: "JAMESTOWN · 1607", icon: "people", color: MARK.people, at: at("jamestown"), from: cue("S32", "english", 1, -0.2), to: cue("S32", "john", 1, -0.4) },
  { name: "JOHN ELIOT · 1663", icon: "book", color: MARK.writing, at: at("roxbury"), from: cue("S32", "john", 1, -0.2), to: lineEnd("S32") + s(0.4) },
);
PULSES.push(
  { at: at("kongo"), from: cue("S26", "1491"), color: C.gold, rings: 2 },
  { at: at("wittenberg"), from: cue("S30", "theses"), color: "#22d3ff", rings: 2 },
  { at: at("wittenberg"), from: cue("S30", "spread"), color: "#22d3ff", rings: 3 },
  { at: at("wittenberg"), from: cue("S30", "weeks"), color: "#22d3ff", rings: 3 },
);
MAP_PILLS.push(
  { from: cue("S29", "12", 1, -0.2), to: cue("S29", "nearly", 1, -0.2), text: "12.5 MILLION", sub: "FORCED ONTO SHIPS", at: [-28, 8] },
  { from: cue("S29", "nearly", 1, -0.1), to: cue("S29", "many", 1, 0.3), text: "NEARLY 2 MILLION", sub: "DID NOT SURVIVE THE CROSSING", at: [-28, 8] },
  { from: cue("S31", "today", 1, -0.2), to: lineEnd("S31") + s(0.3), text: "TODAY", sub: "ASIA'S LARGEST CHRISTIAN-MAJORITY COUNTRY", at: [114.8, 13.2] },
);
PUNCHES.push(
  {
    from: cue("S26", "letters", 1, -0.3),
    to: lineEnd("S26") + s(0.9),
    y: 250,
    size: 72,
    dim: 0.3,
    lines: [
      [{ text: "THE LETTERS SURVIVE.", f: cue("S26", "letters", 1, -0.1) }],
      [{ text: "THE TRADE DID NOT STOP.", f: cue("S26", "trade", 1, -0.1), color: RED }],
    ],
  },
  {
    from: cue("S32", "and", 1, -0.1),
    to: cue("S32", "1663", 1, -0.2),
    y: 250,
    size: 60,
    dim: 0.3,
    lines: [
      [{ text: "THE FIRST BIBLE PRINTED", f: cue("S32", "first", 1, -0.05) }, { text: "IN THE AMERICAS?", f: cue("S32", "americas", 1, -0.05), color: GOLD_HOOK }],
      [{ text: "NOT ENGLISH.", f: cue("S32", "english", 2, -0.05), color: RED }, { text: "NOT SPANISH.", f: cue("S32", "spanish", 2, -0.05), color: RED }],
    ],
  },
);
CAPTIONS.push(
  { from: cue("S26", "1480s", 1, 0.2), to: cue("S26", "wrote", 1, -0.4), tags: ["HISTORY"], title: "THE KINGDOM OF KONGO", source: "Portuguese ships from the early 1480s · its king baptised, 1491", icon: "water" },
  { from: cue("S26", "wrote", 1, -0.2), to: cue("S26", "letters", 1, -0.4), tags: ["HISTORY"], title: "AFONSO I OF KONGO · 1526", source: "his letters to João III of Portugal (paraphrased, not quoted)", icon: "letter" },
  { from: cue("S27", "line", 1, -0.3), to: lineEnd("S27") + s(0.6), tags: ["HISTORY"], title: "THE TREATY OF TORDESILLAS · 1494", source: "a line 370 leagues west of the Cape Verde islands", icon: "scroll" },
  { from: cue("S28", "aztec", 1, -0.2), to: cue("S28", "some", 1, -0.3), tags: ["HISTORY"], title: "CONQUEST · 1521–1532", source: "Tenochtitlan falls, 1521 · Atahualpa taken at Cajamarca, 1532", icon: "flame" },
  { from: cue("S28", "friar", 1, -0.2), to: lineEnd("S28") + s(0.4), tags: ["HISTORY"], title: "BARTOLOMÉ DE LAS CASAS (1484–1566)", source: "fifty years recording the cruelty, arguing the native peoples were free", icon: "letter" },
  { from: cue("S29", "about", 1, -0.2), to: cue("S29", "many", 1, 0.2), tags: ["HISTORY"], title: "THE ATLANTIC SLAVE TRADE", source: "SlaveVoyages: about 12.5 million embarked, 10.7 million landed · routes illustrative", icon: "chain" },
  { from: cue("S30", "luther", 1, -0.3), to: cue("S30", "decades", 1, -0.3), tags: ["HISTORY"], title: "LUTHER'S 95 THESES · 1517", source: "sent with his letter of 31 October 1517, then printed across Germany", icon: "scroll" },
  { from: cue("S31", "francis", 1, -0.2), to: cue("S31", "philippines", 1, -0.3), tags: ["HISTORY"], title: "FRANCIS XAVIER IN JAPAN · 1549", source: "his letters from Kagoshima · route illustrative", icon: "cross" },
  { from: cue("S32", "1663", 1, -0.2), to: lineEnd("S32") + s(0.4), tags: ["HISTORY", "ARCHAEOLOGY"], title: "THE ELIOT BIBLE · 1663", source: "the whole Bible in the Massachusett language, printed at Cambridge, Massachusetts", icon: "scroll" },
);
CLIPS.push(
  // into the Atlantic (3D shot 10): after the card, a caravel on a long swell
  { id: "atlantic", file: "footage/10-atlantic-3d.mp4", from: CHAPTERS[4].card + CARD_FRAMES - 8, to: cue("S26", "portuguese", 1, 0.4), srcStart: 0 },
  // the crossing (3D shot 11): a night sea, a dark hull, held in silence after the line
  { id: "crossing", file: "footage/11-crossing-3d.mp4", from: cue("S29", "many", 1, 0.2), to: S30 + s(0.2), srcStart: 0 },
);
YEARS.push(
  { f: S26 - s(1.0), value: 1453, label: "1453" },
  { f: S26 + s(0.6), value: 1482, label: "1480s", roll: true },
  { f: cue("S26", "1491", 1, -0.6), value: 1482, label: "1480s" },
  { f: cue("S26", "1491"), value: 1491, label: "1491", roll: true },
  { f: cue("S26", "wrote", 1, -0.6), value: 1491, label: "1491" },
  { f: cue("S26", "wrote"), value: 1526, label: "1526", roll: true },
  { f: cue("S27", "1492", 1, -0.6), value: 1526, label: "1526" },
  { f: cue("S27", "1492"), value: 1492, label: "1492", roll: true },
  { f: cue("S27", "two", 1, -0.4), value: 1492, label: "1492" },
  { f: cue("S27", "two", 1, 1.0), value: 1494, label: "1494", roll: true },
  { f: cue("S28", "1521", 1, -0.6), value: 1494, label: "1494" },
  { f: cue("S28", "1521"), value: 1521, label: "1521", roll: true },
  { f: cue("S28", "1532", 1, -0.6), value: 1521, label: "1521" },
  { f: cue("S28", "1532"), value: 1532, label: "1532", roll: true },
  { f: cue("S29", "slave", 1, -0.6), value: 1532, label: "1532" },
  { f: cue("S29", "slave"), value: 1700, label: "1500s–1860s", roll: true },
  { f: cue("S30", "1517", 1, -0.6), value: 1700, label: "1500s–1860s" },
  { f: cue("S30", "1517"), value: 1517, label: "1517", roll: true },
  { f: cue("S31", "1549", 1, -0.6), value: 1517, label: "1517" },
  { f: cue("S31", "1549"), value: 1549, label: "1549", roll: true },
  { f: cue("S31", "1565", 1, -0.6), value: 1549, label: "1549" },
  { f: cue("S31", "1565"), value: 1565, label: "1565", roll: true },
  { f: cue("S32", "1620", 1, -0.6), value: 1565, label: "1565" },
  { f: cue("S32", "1620"), value: 1620, label: "1620", roll: true },
  { f: cue("S32", "1663", 1, -0.6), value: 1620, label: "1620" },
  { f: cue("S32", "1663"), value: 1663, label: "1663", roll: true },
);
SFX.push(
  { file: "sfx/surf", f: CHAPTERS[4].card + CARD_FRAMES - 10, volume: 0.22 },
  { file: "sfx/flight-2", f: cue("S26", "congo", 1, -0.8), volume: 0.12 },
  { file: "sfx/bloom-minor", f: cue("S26", "1491"), volume: 0.12 },
  { file: "sfx/boom-1", f: cue("S26", "trade", 1, -0.1), volume: 0.13 },
  { file: "sfx/flight-3", f: S27 - s(0.2), volume: 0.12 },
  { file: "sfx/rise", f: cue("S27", "line", 1, -0.5), volume: 0.13 },
  { file: "sfx/flight-1", f: cue("S28", "aztec", 1, -0.6), volume: 0.12 },
  { file: "sfx/flight-4", f: cue("S28", "1532", 1, -0.5), volume: 0.12 },
  { file: "sfx/surf", f: cue("S29", "many", 1, 0.1), volume: 0.2 },
  { file: "sfx/flight-2", f: S30 - s(0.3), volume: 0.12 },
  { file: "sfx/light-swell", f: cue("S30", "spread", 1, -0.4), volume: 0.12 },
  { file: "sfx/flight-3", f: S31 - s(0.2), volume: 0.12 },
  { file: "sfx/flight-1", f: S32 - s(0.2), volume: 0.12 },
  { file: "sfx/boom-3", f: cue("S32", "english", 2, -0.1), volume: 0.12 },
);

// =====================================================================================================
// ---------- VI · To the Ends of the Earth (1730s-today) and the outro ----------
// =====================================================================================================
const S33 = lineStart("S33");
const S35 = lineStart("S35");
const S36 = lineStart("S36");
const S37 = lineStart("S37");
const S38 = lineStart("S38");
cams.push(
  { f: S33 - s(1.6), v: { lon: -35, lat: 46, radius: 1050 } },
  { f: cue("S33", "sent", 1, -0.2), v: { lon: 25, lat: 25, radius: 470 } },
  { f: lineEnd("S33") + s(0.2), v: { lon: 40, lat: 20, radius: 460 } },
  { f: cue("S34", "india", 1, 0.0), v: { lon: 50, lat: 5, radius: 600 } },
  { f: cue("S34", "languages", 1, -0.2), v: { lon: 88.3, lat: 22.7, radius: 3000 } },
  { f: cue("S34", "pacific", 1, -0.3), v: { lon: -175, lat: -22, radius: 850 } },
  { f: cue("S34", "livingston", 1, -0.4), v: { lon: 24, lat: -13, radius: 1400 } },
  { f: cue("S34", "falls", 1, -0.2), v: { lon: 25.9, lat: -17.9, radius: 3800 } },
  { f: lineEnd("S34"), v: { lon: 25.9, lat: -17.9, radius: 4200 } },
  { f: S35 + s(1.2), v: { lon: 122, lat: 38.5, radius: 3000 } },
  { f: cue("S35", "today", 1, -0.2), v: { lon: 127.8, lat: 36.3, radius: 5200 } },
  { f: lineEnd("S35"), v: { lon: 127.6, lat: 36.4, radius: 5400 } },
  { f: S36 + s(0.8), v: { lon: 113, lat: 36, radius: 2600 } },
  { f: cue("S36", "communist", 1, -0.4), v: { lon: 55, lat: 52, radius: 700 } },
  { f: cue("S36", "europe", 1, -0.3), v: { lon: 22, lat: 50, radius: 1500 } },
  { f: cue("S36", "china", 2, -0.4), v: { lon: 108, lat: 33, radius: 1700 } },
  { f: lineEnd("S36"), v: { lon: 106, lat: 33, radius: 1650 } },
  { f: S37 + s(0.4), v: { lon: 15, lat: 30, radius: 470 } },
  { f: cue("S37", "1910", 1, -0.2), v: { lon: 15, lat: 42, radius: 520 } },
  { f: cue("S37", "today", 2, -0.2), v: { lon: 18, lat: -5, radius: 520 } },
  { f: lineEnd("S37") + s(0.6), v: { lon: 20, lat: -2, radius: 500 } },
  { f: S38 + s(0.6), v: { lon: 32, lat: 22, radius: 440 } },
  { f: cue("S38", "jerusalem", 1, -0.2), v: { lon: 35.2, lat: 31.5, radius: 470 } },
  { f: lineEnd("S38") + s(5.0), v: { lon: 10, lat: 22, radius: 430 } },
);
tilts.push(
  { from: cue("S34", "languages", 1, -0.4), to: cue("S34", "missionaries", 1, 0.0), yaw: [-5, 4], zoom: [1.06, 1.09] },
  { from: cue("S34", "livingston", 1, -0.6), to: lineEnd("S34") - s(2.0), yaw: [5, -5], zoom: [1.05, 1.09], pitch: 36 },
  { from: S35 + s(0.6), to: lineEnd("S35") + s(0.3), yaw: [-6, 5], zoom: [1.06, 1.1] },
  { from: S36, to: cue("S36", "communist", 1, -0.6), yaw: [5, -4], zoom: [1.06, 1.09] },
  { from: cue("S36", "europe", 1, -0.4), to: lineEnd("S36") + s(0.2), yaw: [-5, 5], zoom: [1.05, 1.08], pitch: 34 },
);
// the Great Awakening, then the new travellers: lines from Britain to the ends of the earth
PULSES.push(
  { at: at("london"), from: cue("S33", "revival"), color: C.gold, rings: 3 },
  { at: at("northampton"), from: cue("S33", "american"), color: C.gold, rings: 3 },
  { at: at("bayofislands"), from: cue("S34", "1814"), color: C.gold, rings: 2 },
  { at: at("tahiti"), from: cue("S34", "1797"), color: C.gold, rings: 2 },
  { at: at("beijing"), from: cue("S36", "1900"), color: "#9aa0a8", rings: 3 },
);
// from Britain: Calcutta (Carey), Tahiti (LMS), New Zealand (CMS), Calabar (Slessor), Canton (Morrison),
// the Zambezi (Livingstone), the Cape (LMS); from New England: Rangoon (Judson, an American, 1813)
const TRAVEL: Stop[] = ["calcutta", "tahiti", "bayofislands", "calabar", "canton", "victoriafalls", "capetown"];
ARCS.push(
  ...TRAVEL.map((stop, i) => ({ a: at("london"), b: at(stop), from: cue("S33", "traveller", 1, -0.4) + i * 3, to: lineEnd("S33") + s(0.6), color: C.gold, burst: true, dur: 36 })),
  { a: at("salem"), b: at("rangoon"), from: cue("S33", "traveller", 1, -0.4) + TRAVEL.length * 3, to: lineEnd("S33") + s(0.6), color: C.gold, burst: true, dur: 44 },
);
ROUTES.push(
  { id: "carey", pts: toPts(["london", [-17.5, 14.7], [5, -5], "capetown", [55, -15], [80, 6], [88.0, 21.5], "calcutta"], "sea"), color: C.gold, from: cue("S34", "sailed", 1, -0.3), dur: s(2.4), to: cue("S34", "missionaries", 1, 0.2) },
  { id: "livingstone", pts: toPts(["luanda", [17.0, -9.5], [22.0, -12.5], [24.0, -15.5], "victoriafalls", [30.0, -15.8], [33.6, -16.2], [35.5, -17.0], "quelimane"]), color: C.gold, from: cue("S34", "crossed", 2, -0.2), dur: s(2.6), to: lineEnd("S34") + s(0.4), style: "approx" },
  { id: "yi", pts: toPts(["beijing", [119.6, 39.9], [121.6, 41.0], [124.4, 40.1], [126.0, 39.0], "seoul"]), color: C.gold, from: cue("S35", "carried", 1, -0.3), dur: s(1.6), to: lineEnd("S35") + s(0.3) },
);
LIFTS.push(
  { region: "SouthKorea", color: C.gold, from: cue("S35", "today", 1, -0.2), to: lineEnd("S35") + s(0.4), label: "SOUTH KOREA", labelAt: [128.3, 35.6] },
);
OVERLAYS.push(
  { region: "Communist", color: "#9aa0a8", stroke: "#e2e5ea", from: cue("S36", "communist", 1, -0.3), to: cue("S36", "fell", 1, 0.9), fill: 0.32, label: "COMMUNIST STATES · 20TH CENTURY · APPROXIMATE", labels: [{ at: [60, 60], from: cue("S36", "communist", 1, 0.2), to: cue("S36", "europe", 1, -0.2) }] },
  { region: "Europe", color: C.gold, stroke: "#ffe6a0", from: cue("S37", "1910", 1, -0.3), to: cue("S37", "today", 2, 0.0), fill: 0.32, label: "EUROPE", labels: [{ at: [25, 56], from: cue("S37", "1910", 1, 0.3), to: cue("S37", "today", 2, -0.2) }] },
  { region: "SubSaharan", color: C.gold, stroke: "#ffe6a0", from: cue("S37", "today", 2, -0.2), to: lineEnd("S38") + s(1.0), fill: 0.36, label: "SUB-SAHARAN AFRICA", labels: [{ at: [22, 2], from: cue("S37", "africa", 1, 0.0), to: lineEnd("S37") + s(0.8) }] },
);
// churches reopen in the former Eastern bloc (illustrative)
DOTS.push(...scatter("Communist", 400, 77).filter((p) => p[0] < 45 && p[1] < 62).slice(0, 60).map((p, i) => ({ at: p, from: cue("S36", "opened", 1, -0.4) + Math.round(i * 0.5), to: cue("S36", "china", 2, 0.2), size: 4 })));
PINS.push(
  { name: "CALCUTTA · 1793", icon: "ship", color: MARK.people, at: at("calcutta"), from: cue("S34", "1793", 1, -0.2), to: cue("S34", "translated", 1, -0.3) },
  { name: "SERAMPORE · 1800", icon: "book", color: MARK.writing, at: at("serampore"), from: cue("S34", "translated", 1, -0.1), to: cue("S34", "missionaries", 1, 0.0) },
  { name: "TAHITI · 1797", icon: "ship", color: MARK.people, at: at("tahiti"), from: cue("S34", "tahiti", 1, -0.2), to: cue("S34", "livingston", 1, -0.4) },
  { name: "NEW ZEALAND · 1814", icon: "cross", color: MARK.faith, at: at("bayofislands"), from: cue("S34", "zealand", 1, -0.2), to: cue("S34", "livingston", 1, -0.4) },
  { name: "LUANDA", icon: "walk", color: MARK.people, at: at("luanda"), from: cue("S34", "crossed", 2, -0.2), to: lineEnd("S34") - s(1.6) },
  { name: "QUELIMANE", icon: "walk", color: MARK.people, at: at("quelimane"), from: cue("S34", "coast", 2, -0.2), to: lineEnd("S34") - s(1.6) },
  { name: "MOSI-OA-TUNYA", icon: "water", color: "#22d3ff", at: at("victoriafalls"), from: cue("S34", "falls", 1, -0.2), to: lineEnd("S34") },
  { name: "BEIJING · 1784", icon: "water", color: MARK.faith, at: at("beijing"), from: cue("S35", "1784", 1, -0.2), to: cue("S35", "today", 1, -0.2) },
  { name: "SEOUL", icon: "book", color: MARK.writing, at: at("seoul"), from: cue("S35", "home", 1, -0.2), to: cue("S35", "today", 1, -0.2) },
  { name: "BOXER UPRISING · 1900", icon: "flame", color: MARK.persecution, at: at("beijing"), from: cue("S36", "1900", 1, -0.2), to: cue("S36", "communist", 1, -0.6) },
  { name: "ALBANIA · 1967", icon: "chain", color: "#9aa0a8", at: at("tirana"), from: cue("S36", "albania", 1, -0.2), to: cue("S36", "europe", 1, 0.2) },
  { name: "CHINA TODAY", icon: "people", color: MARK.people, at: [112, 32], from: cue("S36", "china", 2, -0.2), to: lineEnd("S36") + s(0.3) },
);
MAP_PILLS.push(
  { from: cue("S34", "dozens", 1, -0.2), to: cue("S34", "missionaries", 1, 0.0), text: "DOZENS OF LANGUAGES", sub: "CAREY AND HIS COLLEAGUES", at: [86.5, 26.4] },
  { from: cue("S35", "quarter", 1, -0.3), to: lineEnd("S35") + s(0.3), text: "27.6%", sub: "SOUTH KOREA · 2015 CENSUS", at: [129.8, 38.2] },
  { from: cue("S36", "millions", 1, -0.4), to: lineEnd("S36") + s(0.3), text: "TENS OF MILLIONS", sub: "BY MOST ESTIMATES", at: [104, 37.5] },
  { from: cue("S37", "1910", 1, 0.3), to: cue("S37", "today", 2, -0.2), text: "1910 · ABOUT 2 IN 3", sub: "OF ALL CHRISTIANS LIVED IN EUROPE · PEW", at: [15, 48] },
  { from: cue("S37", "sahara", 1, -0.4), to: lineEnd("S37") + s(1.0), text: "2020 · 30.7%", sub: "THE LARGEST SHARE OF ANY REGION · PEW", at: [20, -10] },
);
GLOWS.push({ from: cue("S38", "almost", 1, -0.2), to: lineEnd("S38") + s(5.0), fadeIn: s(1.4), fadeOut: s(0.6) });
// the outro: every journey of the film glows back at once, from Jerusalem
const ALL_PLACES: Stop[] = [...BURST, "antioch", "nicaea", "carthage", "aksum", "armenia" as Stop, "canterbury", "iceland", "kagoshima", "manila", "seoul", "serampore", "bayofislands", "tahiti", "victoriafalls", "quebec", "staugustine", "kongo", "uppsala"].filter((p, i, a) => a.indexOf(p) === i && p in P) as Stop[];
ARCS.push(...ALL_PLACES.map((stop, i) => ({ a: at("jerusalem"), b: at(stop), from: cue("S38", "one", 1, -0.2) + Math.round(i * 1.5), to: lineEnd("S38") + s(5.0), color: C.gold, burst: true, dur: 40 })));
PULSES.push({ at: at("jerusalem"), from: cue("S38", "one", 1, -0.1), color: C.gold, rings: 3 }, { at: at("jerusalem"), from: cue("S38", "jerusalem"), color: C.gold, rings: 3 });
SCRIPTURE_CARDS.push({ from: cue("S38", "jerusalem", 1, -0.5), to: cue("S38", "where", 1, -0.3), ref: "ACTS 1:8", text: "“You will be my witnesses in Jerusalem, and in all Judea and Samaria, and to the ends of the earth.”" });
PUNCHES.push(
  {
    from: cue("S33", "and", 1, -0.1),
    to: lineEnd("S33") + s(1.0),
    y: 250,
    size: 64,
    dim: 0.25,
    lines: [[{ text: "A NEW KIND", f: cue("S33", "new", 1, -0.05) }, { text: "OF TRAVELLER", f: cue("S33", "traveller", 1, -0.1), color: GOLD_HOOK }]],
  },
  {
    from: S35 - s(0.1),
    to: cue("S35", "in", 1, 0.2),
    y: 250,
    size: 72,
    dim: 0.3,
    lines: [[{ text: "THE MOST", f: cue("S35", "most", 1, -0.05) }, { text: "SURPRISING STORY?", f: cue("S35", "surprising", 1, -0.05), color: GOLD_HOOK }]],
  },
  {
    from: S37 - s(0.1),
    to: cue("S37", "in", 1, 0.2),
    y: 250,
    size: 64,
    dim: 0.25,
    lines: [[{ text: "SO WHERE IS", f: cue("S37", "where", 1, -0.05) }, { text: "CHRISTIANITY TODAY?", f: cue("S37", "christianity", 1, -0.05), color: GOLD_HOOK }]],
  },
  {
    from: cue("S38", "where", 1, -0.1),
    to: lineEnd("S38") + s(4.6),
    y: 540,
    size: 64,
    dim: 0.45,
    lines: [
      [{ text: "WHERE DID THE FAITH", f: cue("S38", "where", 1, -0.05) }],
      [{ text: "FIRST REACH", f: cue("S38", "first", 1, -0.05) }, { text: "YOUR FAMILY?", f: cue("S38", "your", 1, -0.05), color: GOLD_HOOK }],
      [{ text: "TELL US IN THE COMMENTS", f: cue("S38", "tell", 1, -0.05), color: "#c8d0e0" }],
    ],
  },
);
CAPTIONS.push(
  { from: cue("S33", "revival", 1, -0.2), to: cue("S33", "and", 1, -0.3), tags: ["HISTORY"], title: "THE GREAT AWAKENING · 1730s–40s", source: "revival in Britain and its American colonies", icon: "flame" },
  { from: cue("S34", "william", 1, -0.2), to: cue("S34", "missionaries", 1, -0.2), tags: ["HISTORY"], title: "WILLIAM CAREY · 1793", source: "a shoemaker; with his colleagues at Serampore, the Bible in dozens of languages", icon: "scroll" },
  { from: cue("S34", "missionaries", 1, 0.0), to: cue("S34", "livingston", 1, -0.4), tags: ["HISTORY"], title: "ACROSS THE PACIFIC", source: "Tahiti, 1797 · New Zealand, Christmas Day 1814", icon: "cross" },
  { from: cue("S34", "livingston", 1, -0.2), to: cue("S34", "mosey", 1, -0.5), tags: ["HISTORY"], title: "DAVID LIVINGSTONE · 1854–56", source: "Luanda to Quelimane, coast to coast · the falls, 1855 · route approximate", icon: "water" },
  { from: cue("S35", "1784", 1, -0.2), to: lineEnd("S35") + s(0.4), tags: ["HISTORY"], title: "YI SEUNG-HUN · 1784", source: "baptised in Beijing, he carried the faith home to Korea himself", icon: "water" },
  { from: cue("S36", "1900", 1, -0.2), to: cue("S36", "communist", 1, -0.4), tags: ["HISTORY"], title: "THE BOXER UPRISING · 1900", source: "tens of thousands of Chinese Christians killed", icon: "flame" },
  { from: cue("S36", "communist", 1, -0.2), to: cue("S36", "china", 2, -0.4), tags: ["HISTORY"], title: "CLOSED, THEN OPENED", source: "churches closed from Russia to Albania (all of them, 1967) · reopened as the governments fell, 1989–91", icon: "cross" },
  { from: cue("S37", "1910", 1, -0.2), to: lineEnd("S37") + s(0.8), tags: ["HISTORY"], title: "THE MAP TURNS SOUTH", source: "Pew Research Center (2011, 2025): 1910 and 2020", icon: "cross" },
);
CLIPS.push(
  // Mosi-oa-Tunya (shot 12): "the smoke that thunders"
  { id: "falls", file: "footage/12-victoria-falls.mp4", from: cue("S34", "mosey", 1, -0.5), to: lineEnd("S34") + s(0.9), srcStart: 0.4 },
);
YEARS.push(
  { f: S33 - s(1.2), value: 1663, label: "1663" },
  { f: S33 + s(0.6), value: 1735, label: "1730s", roll: true },
  { f: cue("S34", "1793", 1, -0.6), value: 1735, label: "1730s" },
  { f: cue("S34", "1793"), value: 1793, label: "1793", roll: true },
  { f: cue("S34", "1797", 1, -0.6), value: 1793, label: "1793" },
  { f: cue("S34", "1797"), value: 1797, label: "1797", roll: true },
  { f: cue("S34", "1814", 1, -0.6), value: 1797, label: "1797" },
  { f: cue("S34", "1814"), value: 1814, label: "1814", roll: true },
  { f: cue("S34", "livingston", 1, -0.4), value: 1814, label: "1814" },
  { f: cue("S34", "livingston", 1, 1.0), value: 1855, label: "1854–56", roll: true },
  { f: cue("S35", "1784", 1, -0.6), value: 1855, label: "1854–56" },
  { f: cue("S35", "1784"), value: 1784, label: "1784", roll: true },
  { f: cue("S35", "today", 1, -0.6), value: 1784, label: "1784" },
  { f: cue("S35", "today"), value: 2015, label: "TODAY", roll: true },
  { f: cue("S36", "1900", 1, -0.6), value: 2015, label: "TODAY" },
  { f: cue("S36", "1900"), value: 1900, label: "1900", roll: true },
  { f: cue("S36", "communist", 1, -0.6), value: 1900, label: "1900" },
  { f: cue("S36", "communist"), value: 1950, label: "20TH CENTURY", roll: true },
  { f: cue("S36", "fell", 1, -0.6), value: 1950, label: "20TH CENTURY" },
  { f: cue("S36", "fell"), value: 1991, label: "1989–91", roll: true },
  { f: cue("S36", "today", 1, -0.6), value: 1991, label: "1989–91" },
  { f: cue("S36", "today"), value: 2020, label: "TODAY", roll: true },
  { f: cue("S37", "1910", 1, -0.6), value: 2020, label: "TODAY" },
  { f: cue("S37", "1910"), value: 1910, label: "1910", roll: true },
  { f: cue("S37", "today", 2, -0.6), value: 1910, label: "1910" },
  { f: cue("S37", "today", 2), value: 2020, label: "TODAY", roll: true },
);
// "est. Christians" only where Pew gives a figure: 1910 and 2020
EST.push(
  { from: cue("S37", "1910"), to: cue("S37", "today", 2, -0.1), text: "est. ~600 million · Pew" },
  { from: cue("S37", "today", 2, 0.1), to: lineEnd("S38") + s(5.0), text: "est. 2.3 billion · Pew" },
);
SFX.push(
  { file: "sfx/light-swell", f: cue("S33", "revival", 1, -0.4), volume: 0.12 },
  { file: "sfx/dive-whoosh", f: cue("S33", "sent", 1, -0.3), volume: 0.15 },
  { file: "sfx/bloom-major", f: cue("S33", "traveller", 1, -0.2), volume: 0.12 },
  { file: "sfx/flight-2", f: cue("S34", "sailed", 1, -0.3), volume: 0.12 },
  { file: "sfx/flight-3", f: cue("S34", "pacific", 1, -0.7), volume: 0.12 },
  { file: "sfx/flight-4", f: cue("S34", "livingston", 1, -0.8), volume: 0.12 },
  { file: "sfx/surf", f: cue("S34", "mosey", 1, -0.5), volume: 0.2 },
  { file: "sfx/boom-3", f: cue("S35", "surprising", 1, -0.1), volume: 0.12 },
  { file: "sfx/flight-1", f: S35 + s(0.6), volume: 0.12 },
  { file: "sfx/bloom-minor", f: cue("S35", "today", 1, -0.1), volume: 0.12 },
  { file: "sfx/fire", f: cue("S36", "1900", 1, -0.3), volume: 0.08 },
  { file: "sfx/flight-2", f: cue("S36", "communist", 1, -0.8), volume: 0.12 },
  { file: "sfx/light-swell", f: cue("S36", "opened", 1, -0.5), volume: 0.13 },
  { file: "sfx/boom-2", f: cue("S37", "christianity", 1, -0.1), volume: 0.12 },
  { file: "sfx/dive-whoosh", f: cue("S37", "today", 2, -0.5), volume: 0.15 },
  { file: "sfx/bloom-major", f: cue("S37", "africa", 1, -0.1), volume: 0.13 },
  { file: "sfx/light-swell", f: cue("S38", "one", 1, -0.4), volume: 0.13 },
  { file: "sfx/finale-hit", f: cue("S38", "ends", 1, -0.1), volume: 0.14 },
);

// ---------- The evidence of Chapters III-V: the real objects ----------
EVIDENCE.push(
  {
    // S15: a page of Ulfilas' Gothic Gospels, silver (and gold) ink on purple vellum
    id: "codex",
    from: cue("S15", "copy", 1, -0.3),
    to: cue("S15", "sweden", 1, -0.1),
    tags: ["ARCHAEOLOGY"],
    title: "THE CODEX ARGENTEUS · c. 520",
    source: "Ulfilas' Gothic Gospels, silver ink on purple · Uppsala University Library",
    plates: [
      {
        file: "evidence/codex-argenteus-uppsala.jpg",
        size: [2454, 3003],
        from: cue("S15", "copy", 1, -0.3),
        to: cue("S15", "sweden", 1, -0.1),
        focus: [0.46, 0.35],
        zoom: [1, 1.06],
        marks: [{ kind: "box", f: cue("S15", "silver", 1, -0.1), at: [0.46, 0.08], rect: [0.12, 0.09, 0.68, 0.53], label: "SILVER INK ON PURPLE", labelAt: [0.46, 0.072] }],
        credit: "Codex Argenteus, John 12 · Uppsala University Library (CC0)",
      },
    ],
  },
  {
    // S19: the Xi'an Stele itself (Beilin Museum), framed on its carved head and title
    id: "stele",
    from: cue("S19", "carved", 1, -0.35),
    to: cue("S19", "alopin", 1, -0.2),
    tags: ["ARCHAEOLOGY"],
    title: "THE XI'AN STELE · 781",
    source: "2.79 m tall · found in the 1620s · Beilin Museum, Xi'an",
    plates: [
      {
        file: "evidence/xian-stele.jpg",
        size: [2150, 5100],
        from: cue("S19", "carved", 1, -0.35),
        to: cue("S19", "alopin", 1, -0.2),
        fit: "photo",
        anchor: true,
        focus: [0.5, 0.14],
        zoom: [1, 1.06],
        marks: [{ kind: "box", f: cue("S19", "781", 1, -0.1), at: [0.5, 0.09], rect: [0.392, 0.093, 0.222, 0.128], label: "ITS CARVED TITLE", labelAt: [0.5, 0.088] }],
        credit: "Gary Todd / Wikimedia Commons (CC0)",
      },
    ],
  },
  {
    // S22: the great Jelling stone, its runes
    id: "jelling",
    from: cue("S22", "runestone", 1, -0.3),
    to: cue("S22", "poland", 1, -0.3),
    tags: ["ARCHAEOLOGY"],
    title: "THE JELLING STONE · c. 965",
    source: "King Harald's runestone: he \"made the Danes Christian\" · Jelling, Denmark",
    plates: [
      {
        file: "evidence/jelling-runestone.jpg",
        size: [1024, 1444],
        from: cue("S22", "runestone", 1, -0.3),
        to: cue("S22", "poland", 1, -0.3),
        fit: "photo",
        anchor: true,
        focus: [0.75, 0.74],
        zoom: [1, 1.05],
        marks: [{ kind: "box", f: cue("S22", "says", 1, -0.1), at: [0.83, 0.7], rect: [0.73, 0.725, 0.2, 0.085], label: "RUNES", labelAt: [0.83, 0.715] }],
        credit: "Per Meistrup / Wikimedia Commons (CC BY-SA 4.0)",
      },
    ],
  },
  {
    // S32: the Eliot Bible's title page (1663)
    id: "eliot",
    from: cue("S32", "1663", 1, -0.3),
    to: lineEnd("S32") + s(0.5),
    tags: ["ARCHAEOLOGY"],
    title: "THE ELIOT BIBLE · 1663",
    source: "the whole Bible in the Massachusett language · printed at Cambridge, Massachusetts",
    plates: [
      {
        file: "evidence/eliot-bible-1663.jpg",
        size: [2396, 3160],
        from: cue("S32", "1663", 1, -0.3),
        to: lineEnd("S32") + s(0.5),
        focus: [0.5, 0.45],
        zoom: [1, 1.05],
        marks: [
          { kind: "box", f: cue("S32", "1663", 1, 0.1), at: [0.495, 0.88], rect: [0.415, 0.893, 0.16, 0.034], label: "1663", labelAt: [1.3, 0.916] },
          { kind: "box", f: cue("S32", "elliott", 1, -0.1), at: [0.5, 0.6], rect: [0.23, 0.613, 0.54, 0.038], label: "THE TRANSLATOR", labelAt: [1.36, 0.638] },
          { kind: "box", f: cue("S32", "massachusetts", 1, -0.3), at: [0.5, 0.18], rect: [0.125, 0.186, 0.735, 0.052], label: "THE WHOLE BIBLE", labelAt: [1.36, 0.218] },
        ],
        credit: "Houghton Library, Harvard (public domain)",
      },
    ],
  },
);

// ---------- Chapter openings: the first seconds after each card hit hard ----------
// The chapter's first line lands as a headline (it is the chapter's hook), with an impact.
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
FIRES.push({ at: at("rome"), from: cue("S8", "great", 1, -0.3), to: cue("S8", "carthage", 1, -0.5) });
SFX.push(
  { file: "sfx/boom-1", f: cue("S3", "execution", 1, -0.12), volume: 0.13 },
  { file: "sfx/boom-3", f: cue("S8", "life", 1, -0.1), volume: 0.13 },
);
// every chapter card lands on a hit
for (const ch of CHAPTERS) {
  SFX.push({ file: "sfx/rise", f: ch.card - s(0.9), volume: 0.1 }, { file: "sfx/boom-2", f: ch.card + 3, volume: 0.15 });
}

// Crowns on the words (see Crown above)
CROWNS.push(
  { at: at("rome"), f: cue("S2", "emperor"), to: cue("S2", "stone", 1, -0.1) },
  { at: at("kongo"), f: cue("S2", "king"), to: cue("S2", "and", 1, 0.2) },
  { at: at("vagharshapat"), f: cue("S10", "king"), to: lineEnd("S10") + s(0.2) },
  { at: at("aksum"), f: cue("S13", "king"), to: cue("S13", "coins", 1, -0.3) },
  { at: at("thessalonica"), f: cue("S14", "emperor"), to: cue("S14", "christian", 1, -0.2) },
  { at: at("ravenna"), f: cue("S16", "emperor"), to: lineEnd("S16") - s(1.0), fall: true },
  { at: at("reims"), f: cue("S18", "kings"), to: cue("S18", "visigoths", 1, -0.2) },
  { at: at("canterbury"), f: cue("S18", "king"), to: cue("S18", "but", 1, 0.6) },
  { at: at("xian"), f: cue("S19", "emperor"), to: lineEnd("S19") + s(0.3) },
  { at: at("rome"), f: cue("S21", "crowned"), to: cue("S21", "sword", 1, -0.4) },
  { at: at("kongo"), f: cue("S26", "king"), to: cue("S26", "slaves", 1, 0.2) },
  { at: at("lisbon"), f: cue("S26", "king", 3), to: cue("S26", "slaves", 1, 0.2) },
  { at: at("cajamarca"), f: cue("S28", "emperor"), to: cue("S28", "native", 1, -0.2), fall: true },
);

setCameraKeys(cams);
setTiltWindows(tilts);
