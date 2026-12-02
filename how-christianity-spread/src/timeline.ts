import { Easing, interpolate } from "remotion";
import narration from "./narration.json";
import type { View } from "./data";

export const FPS = 30;
// 16:9 is this film's format (YouTube). REMOTION_FORMAT=tall is kept only so shared components
// compile; nothing is laid out for it.
export const WIDE = process.env.REMOTION_FORMAT !== "tall";
export const WIDTH = WIDE ? 1920 : 1080;
export const HEIGHT = WIDE ? 1080 : 1920;
export const GOLD = "#ffc93c";
export const LAND = "#2b3150";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.65, 0, 0.35, 1);

// ---------- Narration clock ----------
// The four takes run end to end on one virtual timeline (audio/split_vo.py): every line keeps its
// place ("at"), so the film keeps the takes' own pace. PAD adds seconds before a line: the chapter
// cards, and a breath where the picture needs room (a route to draw, a held shot).
type VoLine = { take: string; at: number; seconds: number; text: string; words: [string, number][] };
const vo = narration as unknown as Record<string, VoLine>;
export const LINE_ORDER = Object.keys(vo);
export const CARD_SECONDS = 2.6;
export const PAD: Record<string, number> = {
  S1: 0.8, // the globe turns before the first word
  S2: 0.4,
  S3: CARD_SECONDS + 0.9, // card I
  S4: 0.4,
  S6: 0.6,
  S7: 4.4, // Paul's routes finish drawing, then the ship in chains (shot 3), held
  S8: CARD_SECONDS + 0.9, // card II
  S13: 1.8, // Nicaea's lines settle
  S15: CARD_SECONDS + 0.9, // card III
  S19: CARD_SECONDS + 0.9, // card IV
  S20: 0.6,
  S26: CARD_SECONDS + 3.2 + 2.0, // a held breath after 1453, card V, then the caravel at sea
  S30: 3.6, // after the crossing: a held breath
  S33: CARD_SECONDS + 1.6, // card VI
  S37: 1.0,
  S38: 1.6,
};
const TAIL = 5.0; // the outro holds after the last word

const LINE_START: Record<string, number> = {};
{
  let pad = 0;
  for (const id of LINE_ORDER) {
    pad += PAD[id] ?? 0;
    LINE_START[id] = Math.round((vo[id].at - vo[LINE_ORDER[0]].at + pad) * FPS);
  }
}
export const lineStart = (id: string) => LINE_START[id];
export const lineFrames = (id: string) => Math.ceil(vo[id].seconds * FPS);
export const lineEnd = (id: string) => LINE_START[id] + lineFrames(id);
export const VO_CUES = LINE_ORDER.map((id) => ({ id, from: LINE_START[id], frames: lineFrames(id) }));
export const TOTAL_FRAMES = lineEnd(LINE_ORDER[LINE_ORDER.length - 1]) + Math.round(TAIL * FPS);

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
// The frame a word is spoken: cue("S4", "rome"), the n-th time with cue("S2", "jerusalem", 2).
// Words are as Whisper heard them (numbers as digits: cue("S7", "112")). An unknown word throws, so
// a typo can't silently mistime the picture.
export const cue = (line: string, word?: string, n = 1, offsetSec = 0) => {
  if (!word) return LINE_START[line] + Math.round(offsetSec * FPS);
  let seen = 0;
  for (const [w, t] of vo[line].words) {
    if (norm(w) === norm(word) && ++seen === n) return LINE_START[line] + Math.round((t + offsetSec) * FPS);
  }
  throw new Error(`cue: "${word}" (#${n}) not found in ${line}: ${vo[line].words.map((w) => w[0]).join(" ")}`);
};

// ---------- Chapters ----------
export type Chapter = { n: string; title: string; years: string; first: string; card: number };
const chapter = (n: string, title: string, years: string, first: string): Chapter => ({
  n,
  title,
  years,
  first,
  // the card sits in the pad before the chapter's first line
  card: LINE_START[first] - Math.round((CARD_SECONDS + 0.6) * FPS),
});
export const CHAPTERS: Chapter[] = [
  chapter("I", "Jerusalem", "c. AD 30–112", "S3"),
  chapter("II", "The Empire", "AD 64–380", "S8"),
  chapter("III", "Beyond the Frontiers", "AD 376–597", "S15"),
  chapter("IV", "Crescent, Crown and Cross", "AD 635–1453", "S19"),
  chapter("V", "New Worlds", "1480s–1663", "S26"),
  chapter("VI", "To the Ends of the Earth", "1730s–today", "S33"),
];
export const CARD_FRAMES = Math.round(CARD_SECONDS * FPS);
export const chapterAt = (frame: number) => [...CHAPTERS].reverse().find((c) => frame >= c.card + CARD_FRAMES - 10);

// ---------- Camera ----------
// One continuous move: a cubic Hermite curve (Catmull-Rom tangents) through camera keys. Holding a
// view = two keys with the same view. Keys come from the scenes (src/scenes.ts).
export type CamKey = { f: number; v: View };
type Key = { f: number; lon: number; lat: number; logR: number };
const shortestLon = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180;
let KEYS: Key[] = [];
export const setCameraKeys = (keys: CamKey[]) => {
  const sorted = [...keys].sort((a, b) => a.f - b.f).filter((k, i, a) => i === 0 || k.f > a[i - 1].f + 2);
  let lon = sorted[0].v.lon;
  KEYS = sorted.map(({ f, v }, k) => {
    if (k > 0) lon = shortestLon(lon, v.lon);
    return { f, lon, lat: v.lat, logR: Math.log(v.radius) };
  });
};
const hermite = (p0: number, p1: number, m0: number, m1: number, t: number, h: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * m1;
};
const tangent = (k: number, field: "lon" | "lat" | "logR") => {
  if (k === 0 || k === KEYS.length - 1) return 0;
  const a = KEYS[k - 1];
  const b = KEYS[k + 1];
  const c = KEYS[k];
  // a held view (same as a neighbour) eases in and out: no overshoot
  if (c[field] === a[field] || c[field] === b[field]) return 0;
  // a turning point (the value goes up then down) is a stop: no overshoot either
  if ((c[field] - a[field]) * (b[field] - c[field]) <= 0) return 0;
  // a near-hold next to a much larger move (a slow drift, then a jump across the world) is a hold:
  // a steep tangent there would swing the camera backwards during the drift
  const inS = Math.abs(c[field] - a[field]) / (c.f - a.f);
  const outS = Math.abs(b[field] - c[field]) / (b.f - c.f);
  if (Math.min(inS, outS) < 0.2 * Math.max(inS, outS)) return 0;
  return (b[field] - a[field]) / (b.f - a.f);
};
export const viewAt = (frame: number): View => {
  if (frame <= KEYS[0].f) return { lon: KEYS[0].lon, lat: KEYS[0].lat, radius: Math.exp(KEYS[0].logR) };
  let k = 0;
  while (k < KEYS.length - 2 && frame > KEYS[k + 1].f) k++;
  const a = KEYS[k];
  const b = KEYS[k + 1];
  const h = b.f - a.f;
  const t = Math.min(1, Math.max(0, (frame - a.f) / h));
  const at = (field: "lon" | "lat" | "logR") => hermite(a[field], b[field], tangent(k, field), tangent(k + 1, field), t, h);
  return { lon: at("lon"), lat: at("lat"), radius: Math.exp(at("logR")) };
};

// ---------- Small helpers for the scenes ----------
// 0 -> 1 between two frames with the channel's curve
export const ramp = (frame: number, a: number, b: number, easing = ease) => interpolate(frame, [a, b], [0, 1], { ...clamp, easing });
// in, hold, out (frames): fades in over `inF`, out over `outF`
export const window = (frame: number, from: number, to: number, inF = 14, outF = 9) =>
  interpolate(frame, [from, from + inF, to - outF, to], [0, 1, 1, 0], clamp);
