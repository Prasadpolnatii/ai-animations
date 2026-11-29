import { geoDistance } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { BEATS, Beat, View } from "./data";
import narration from "./narration.json";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;


const TRAVEL = 20; // frames between a beat's start and its card/route
const SLOT = 108; // regular beat length
const MAJOR_SLOT = 120; // the commission, Thomas and the finale
const VO_LEAD = 3; // a line starts this many frames after its beat begins
const VO_GAP = 17; // after a line ends, the next beat's line starts 20 frames (0.67 s) later: the take's own pace

const vo = narration as Record<string, { beat: number | null; seconds: number; marks?: Record<string, number> }>;
const voFrames = (id: string) => Math.ceil((vo[id]?.seconds ?? 0) * FPS);
// Word timings inside a line (frames from the beat's start), from the take's transcript
export const markFrames = (id: string, word: string, fallback: number) => VO_LEAD + Math.round((vo[id]?.marks?.[word] ?? fallback) * FPS);
// He hits the water on "...and the sea went calm"
export const OVERBOARD_SPLASH_DELAY = markFrames("b04", "and", 2.0);

// The intro runs until its line has been said (and the next can start cleanly).
// The opening dive runs for the intro line (at its natural pace) plus a breath; then the story
// starts on the same globe, from exactly where the dive ends.
export const INTRO_TAIL = 4; // frames after the intro line before the map's text comes in
export const TIMELINE_OFFSET = Math.max(84, 1 + voFrames("intro") + INTRO_TAIL);
export const INTRO_FRAMES = TIMELINE_OFFSET; // the dive hands over to the map scene with no overlap

// birth: the beat starts (card in, route starts drawing from Jerusalem). arrive: the route reaches
// its destination (places, flag, pop-up, sticker, accent sound). For beats without a journey,
// arrive === birth. Each beat is long enough for its narration line.
export type ScheduledBeat = Beat & { index: number; travelStart: number; birth: number; arrive: number; next: number };

// ---------- The underwater shot (FishTest.tsx) ----------
// After "...and the sea went calm" on the globe, we go beneath the surface for the whole shot: his
// plunge from below, the sinking, the fish rising out of the deep and swallowing him (on the word
// "swallowed"), into black; back to the globe for "Three days. Three nights."
export const FISH_SHOT_FRAMES = 186;
export const FISH_SHOT_SWALLOW = 4.85; // s into the shot
export const FISH_SHOT_PLUNGE = 0.3; // s into the shot
const DEEP_CUT = VO_LEAD + voFrames("b04") + 5; // frames into the overboard beat: once "calm" is said

const baseSlot = (b: Beat, index: number) =>
  Math.max(b.major ? MAJOR_SLOT : SLOT, VO_LEAD + voFrames(`b${String(index).padStart(2, "0")}`) + VO_GAP);
// The overboard beat lasts until the next line's "swallowed" meets the swallow in the shot.
const slotFor = (b: Beat, index: number) => {
  const base = baseSlot(b, index);
  if (b.id !== "overboard") return base;
  const swallowAt = DEEP_CUT + Math.round(FISH_SHOT_SWALLOW * FPS);
  return Math.max(base, swallowAt - markFrames("b05", "swallowed", 1.1));
};

const scheduled: ScheduledBeat[] = [];
{
  let t = 0;
  BEATS.forEach((b, index) => {
    const travel = index === 0 ? 10 : TRAVEL;
    const birth = t + travel;
    scheduled.push({ ...b, index, travelStart: t, birth, arrive: birth + (b.journey ?? 0), next: 0 });
    t += slotFor(b, index);
  });
  scheduled.forEach((b, i) => {
    b.next = i < scheduled.length - 1 ? scheduled[i + 1].birth : b.travelStart + slotFor(b, i) + 20;
  });
}
export const SCHEDULE = scheduled;

const last = scheduled[scheduled.length - 1];
export const STORY_END = last.next;
export const OUTRO_START = STORY_END;
export const OUTRO_FRAMES = Math.max(240, 6 + voFrames("outro") + 45); // the closing line, then a beat to read the CTA
export const TIMELINE_FRAMES = OUTRO_START + OUTRO_FRAMES;
export const TOTAL_FRAMES = TIMELINE_OFFSET + TIMELINE_FRAMES;

const ease = Easing.bezier(0.65, 0, 0.35, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const activeBeatIndex = (frame: number) => {
  let i = -1;
  scheduled.forEach((b, j) => {
    if (frame >= b.birth - 6) i = j;
  });
  return Math.max(0, i);
};

export const apostlesAt = (frame: number) => scheduled.filter((b) => b.apostle && frame >= b.birth).length;

export const continentsAt = (frame: number) => {
  let n = 0;
  scheduled.forEach((b) => {
    if (frame >= b.arrive && b.continents) n = b.continents;
  });
  return n;
};

// ---------- Journeys ----------
// A journey rides along the beat's route (its arcs, joined end to end) over `journey` frames.
const journeyEase = Easing.bezier(0.45, 0, 0.25, 1);
const segLengths = (b: Beat) => (b.arcs ?? []).map(([a, z]) => geoDistance(a, z));

export const journeyProgress = (b: ScheduledBeat, frame: number) =>
  b.journey ? journeyEase(Math.min(1, Math.max(0, (frame - b.birth) / b.journey))) : frame >= b.birth ? 1 : 0;

// How far along each segment the journey is (0..1 per segment)
export const segmentProgress = (b: ScheduledBeat, frame: number): number[] => {
  const lens = segLengths(b);
  const total = lens.reduce((a, c) => a + c, 0) || 1;
  const d = journeyProgress(b, frame) * total;
  let acc = 0;
  return lens.map((len) => {
    const t = len > 0 ? Math.min(1, Math.max(0, (d - acc) / len)) : 1;
    acc += len;
    return t;
  });
};

// The frame at which the journey reaches the end of segment k (a place pops there)
export const segmentEndFrame = (b: ScheduledBeat, k: number) => {
  if (!b.journey) return b.birth;
  for (let f = b.birth; f <= b.arrive; f++) if (segmentProgress(b, f)[k] >= 1) return f;
  return b.arrive;
};

// ---------- Camera ----------
// One continuous, silky move: a smooth curve (cubic Hermite with Catmull-Rom tangents, so speed
// changes smoothly everywhere) through each beat's framing, ~25% wider than the beat's own view.
// The camera never snaps back to Jerusalem; it glides from one destination to the next while
// the gold route draws from Jerusalem.
// Jonah is a regional story: beats frame from the whole Mediterranean down to the Levant coast.
// Max radius 5600: tighter than that would upscale the regional satellite texture (60 texels/deg).
const WIDEN = 1;
const wide = (v: View): View => ({ ...v, radius: Math.min(5600, Math.max(400, v.radius * WIDEN)) });
const shortestLon = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180;

type Key = { f: number; lon: number; lat: number; logR: number };
const KEYS: Key[] = (() => {
  const raw: { f: number; v: View }[] = [{ f: 0, v: wide(scheduled[0].view) }];
  scheduled.forEach((b, i) => {
    // the first beat holds its framing until its country has lifted (it starts the glide later)
    if (i === 0) return void raw.push({ f: b.arrive + 24, v: wide(b.view) });
    raw.push({ f: (b.journey ? b.arrive : b.birth) + 10, v: wide(b.view) });
    if (b.hold) raw.push({ f: b.next - b.hold, v: wide(b.view) });
  });
  raw.push({ f: OUTRO_START + OUTRO_FRAMES, v: wide(last.view) });
  let lon = raw[0].v.lon;
  return raw.map(({ f, v }, k) => {
    if (k > 0) lon = shortestLon(lon, v.lon);
    return { f, lon, lat: v.lat, logR: Math.log(v.radius) };
  });
})();

const hermite = (p0: number, p1: number, m0: number, m1: number, t: number, h: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * m1;
};
const tangent = (k: number, field: "lon" | "lat" | "logR") => {
  if (k === 0 || k === KEYS.length - 1) return 0; // ease out of the start, into the end
  // a held framing: still at both ends of the hold (no drift or overshoot)
  const same = (a: Key, b: Key) => a.lon === b.lon && a.lat === b.lat && a.logR === b.logR;
  if (same(KEYS[k], KEYS[k - 1]) || same(KEYS[k], KEYS[k + 1])) return 0;
  return (KEYS[k + 1][field] - KEYS[k - 1][field]) / (KEYS[k + 1].f - KEYS[k - 1].f);
};

// ---------- Opening dive (map frames -TIMELINE_OFFSET..0) ----------
// From high above, the Earth turns in and grows while the camera dives towards Jerusalem, easing
// to a stop exactly on the commission's framing (zero speed there, like the curve below starts).
const DIVE_FROM = { dLon: 26, dLat: -16, radius: 260 }; // from high above the whole Earth
const diveEase = Easing.bezier(0.25, 0.35, 0.2, 1); // moving from the first frame, settling at the end
const diveView = (frame: number): View => {
  const t = diveEase(Math.min(1, Math.max(0, (frame + TIMELINE_OFFSET) / TIMELINE_OFFSET)));
  const end = KEYS[0];
  const r0 = Math.log(DIVE_FROM.radius);
  return {
    lon: end.lon + DIVE_FROM.dLon * (1 - t),
    lat: end.lat + DIVE_FROM.dLat * (1 - t),
    radius: Math.exp(r0 + (end.logR - r0) * t),
  };
};
// 0 at the start of the dive, 1 when it lands
export const diveProgress = (frame: number) => Math.min(1, Math.max(0, (frame + TIMELINE_OFFSET) / TIMELINE_OFFSET));

export const viewAt = (frame: number): View => {
  if (frame < 0) return diveView(frame);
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

// ---------- Arrival highlight: the country lifts off the globe, the apostle's sticker pops ----------
const popEase = Easing.bezier(0.34, 1.4, 0.64, 1); // a little overshoot, then settles
export const liftAt = (b: ScheduledBeat, frame: number) => {
  const up = interpolate(frame, [b.arrive, b.arrive + 14], [0, 1], { ...clamp, easing: popEase });
  const down = interpolate(frame, [b.next - 24, b.next - 6], [0, 1], { ...clamp, easing: ease });
  return Math.max(0, up * (1 - down));
};

// ---------- Country states ----------
// A country "lights" (its flag fades in) when Christianity arrives, and "fades"
// (its flag greys out) when it later became Muslim-majority.
export const LAND = "#2b3150";
export const GOLD = "#ffc93c"; // UI accent: arcs, markers, header
const FILL_FRAMES = 12;
const FADE_FRAMES = 24;

type Transition = { frame: number; kind: "lit" | "faded" };
const transitions = new Map<string, Transition[]>();
scheduled.forEach((b) => {
  const add = (names: string[] | undefined, kind: Transition["kind"]) =>
    names?.forEach((name, k) => {
      const list = transitions.get(name) ?? [];
      // Large groups ripple in rather than switching all at once.
      const ripple = names.length > 10 ? Math.round(Math.min(k, 24) * 0.6) : 0;
      list.push({ frame: b.arrive + 4 + ripple, kind });
      transitions.set(name, list);
    });
  add(b.lit, "lit");
  add(b.faded, "faded");
});

export const countryState = (name: string, frame: number) => {
  let lit = 0;
  let faded = 0;
  let flash = 0;
  for (const tr of transitions.get(name) ?? []) {
    if (frame < tr.frame) break;
    if (tr.kind === "lit") {
      lit = Math.min(1, (frame - tr.frame) / FILL_FRAMES);
      flash = interpolate(frame - tr.frame, [0, 6, 30], [0, 1, 0], clamp);
    } else {
      faded = Math.min(1, (frame - tr.frame) / FADE_FRAMES);
      flash = 0;
    }
  }
  return { lit, faded, flash };
};

// ---------- The 3D storm insert ----------
// The camera dives into the storm clouds over the ship and cuts to the 3D storm at sea; it comes
// back to the globe as the sailors throw him over ("...and the sea went calm"). Map-scene frames.
export const beatById = (id: string) => scheduled.find((b) => b.id === id)!;
export const STORM_IN = beatById("storm").birth + 40;
export const STORM_OUT = Math.min(STORM_IN + 150, beatById("overboard").birth + OVERBOARD_SPLASH_DELAY);
export const STORM_FRAMES = STORM_OUT - STORM_IN;

export const DEEP_IN = beatById("overboard").birth + DEEP_CUT;
export const DEEP_OUT = DEEP_IN + FISH_SHOT_FRAMES;
