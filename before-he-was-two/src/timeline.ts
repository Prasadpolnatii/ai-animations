import { geoDistance } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { BEATS, Beat, JOURNEY_COLORS, LonLat, Mode, P, View, legSteps } from "./data";
import narration from "./narration.json";

export const FPS = 30;
// Two formats from one project: vertical 9:16 (Shorts, Reels; the default) and wide 16:9 (YouTube),
// chosen when rendering: REMOTION_FORMAT=wide npx remotion render Paul out/wide-raw.mp4
export const WIDE = process.env.REMOTION_FORMAT === "wide";
export const WIDTH = WIDE ? 1920 : 1080;
export const HEIGHT = WIDE ? 1080 : 1920;
const R_EARTH = 6371;

// ---------- Narration clock ----------
// The narration is one continuous take. Every line keeps its place in the take ("at"), so the
// video has the take's own pace; PAD adds a breath before a few lines (seconds) where the picture
// needs it: a route to draw, the 3D storm, the music's swell landing on Rome.
type VoLine = { beat: number | null; at: number; seconds: number; marks?: Record<string, number> };
const vo = narration as Record<string, VoLine>;
const LINE_ORDER = Object.keys(vo);
// breaths for the 3D shots: after the cold open, the shepherds' light, the caravan, Herodium, the
// night flight, the pyramids, and before the outro
export const PAD: Record<string, number> = { b00: 1.0, b04: 0.5, b05: 1.5, b07: 0.8, b09: 0.6, b11: 1.4, b12: 1.0, b14: 1.2, outro: 1.5 };
const LINE_START: Record<string, number> = {};
{
  let pad = 0;
  for (const id of LINE_ORDER) {
    pad += PAD[id] ?? 0;
    LINE_START[id] = 1 + Math.round((vo[id].at - vo.intro.at + pad) * FPS);
  }
}
// Video frame (full composition) at which a line starts, and a word inside it
export const lineStart = (id: string) => LINE_START[id];
export const lineFrames = (id: string) => Math.ceil(vo[id].seconds * FPS);
export const markOffset = (id: string, word: string, fallback = 0) => Math.round((vo[id]?.marks?.[word] ?? fallback) * FPS);
export const VO_CUES = LINE_ORDER.map((id) => ({ id, from: LINE_START[id], frames: lineFrames(id) }));

// ---------- Beats ----------
// birth: the card comes in and the route starts drawing. arrive: the route reaches its last stop.
// The map scene's frame 0 is the first beat's birth (the opening dive runs before it).
// An arc is one straight piece of a leg (between a stop and a road waypoint, say); `stop` marks
// the arcs that end at a named town (the walker pauses there).
export type Arc = { a: LonLat; b: LonLat; j: number; drift: boolean; km: number; mode: Mode; stop: boolean; counted: boolean };
export type ScheduledBeat = Beat & {
  index: number;
  travelStart: number;
  birth: number;
  arrive: number;
  next: number;
  arcs: Arc[];
  km: number;
  kmBefore: number;
  countKm: number; // what the counter adds (dashed tradition legs are not counted)
};
const VO_LEAD = 3;
const TRAVEL = 20;
const cueFrame = (b: Beat) => LINE_START[b.line] + (b.mark ? markOffset(b.line, b.mark) : 0) - (b.lead ?? VO_LEAD);
export const TIMELINE_OFFSET = cueFrame(BEATS[0]);
export const INTRO_FRAMES = TIMELINE_OFFSET; // the dive hands over to the map scene with no overlap

const arcsOf = (b: Beat): Arc[] =>
  (b.route ?? []).flatMap((leg) =>
    leg.stops.slice(1).flatMap((s, k) => {
      const steps = legSteps(leg.stops[k], s);
      let from = P[leg.stops[k]] as LonLat;
      return steps.map(([to, mode], i) => {
        const arc = { a: from, b: to, j: leg.j, drift: !!leg.drift, km: geoDistance(from, to) * R_EARTH, mode, stop: i === steps.length - 1, counted: !leg.uncounted };
        from = to;
        return arc;
      });
    }),
  );

const scheduled: ScheduledBeat[] = [];
{
  let kmBefore = 0;
  BEATS.forEach((b, index) => {
    const birth = cueFrame(b) - TIMELINE_OFFSET;
    const arcs = arcsOf(b);
    const km = arcs.reduce((s, a) => s + a.km, 0);
    const countKm = arcs.filter((a) => a.counted).reduce((s, a) => s + a.km, 0);
    scheduled.push({ ...b, index, travelStart: birth - TRAVEL, birth, arrive: birth + (b.journey ?? 0), next: 0, arcs, km, kmBefore, countKm });
    kmBefore += countKm;
  });
}
export const OUTRO_START = lineStart("outro") - 6 - TIMELINE_OFFSET;
scheduled.forEach((b, i) => {
  b.next = i < scheduled.length - 1 ? scheduled[i + 1].birth : OUTRO_START;
});
export const SCHEDULE = scheduled;
export const TOTAL_KM = scheduled.reduce((s, b) => s + b.countKm, 0);
export const beatById = (id: string) => scheduled.find((b) => b.id === id)!;
// A word inside a line, on the map scene's clock
export const markFrame = (line: string, word: string, fallback = 0) => lineStart(line) + markOffset(line, word, fallback) - TIMELINE_OFFSET;

const last = scheduled[scheduled.length - 1];
export const STORY_END = OUTRO_START;
// the closing line, then a beat to read the call to action
export const OUTRO_FRAMES = 6 + lineFrames("outro") + 105;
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

// ---------- Journeys ----------
const journeyEase = Easing.bezier(0.45, 0, 0.25, 1);
export const journeyProgress = (b: ScheduledBeat, frame: number) =>
  b.journey ? journeyEase(Math.min(1, Math.max(0, (frame - b.birth) / b.journey))) : frame >= b.birth ? 1 : 0;

// How far along each arc the journey is (0..1 per arc): even speed in km, with a short pause at
// each town on the way (not at road waypoints)
const DWELL = (b: ScheduledBeat) => {
  const towns = b.arcs.filter((a, i) => a.stop && i < b.arcs.length - 1).length;
  return towns ? Math.min(0.04, 0.3 / towns) * b.km : 0;
};
export const segmentProgress = (b: ScheduledBeat, frame: number): number[] => {
  const dwell = DWELL(b);
  const towns = b.arcs.filter((a, i) => a.stop && i < b.arcs.length - 1).length;
  let d = journeyProgress(b, frame) * ((b.km || 1) + dwell * towns);
  return b.arcs.map((a, i) => {
    const t = a.km > 0 ? Math.min(1, Math.max(0, d / a.km)) : 1;
    d -= a.km;
    if (a.stop && i < b.arcs.length - 1 && d > 0) d = Math.max(0, d - dwell);
    return t;
  });
};

// The frame at which the journey reaches the end of arc k
const arcEndFrame = (b: ScheduledBeat, k: number) => {
  if (!b.journey) return b.birth;
  for (let f = b.birth; f <= b.arrive; f++) if (segmentProgress(b, f)[k] >= 1) return f;
  return b.arrive;
};
// The frame at which a beat's place pops: when the route first reaches it (or at birth)
export const placeFrame = (b: ScheduledBeat, at: LonLat) => {
  const k = b.arcs.findIndex((a) => a.b[0] === at[0] && a.b[1] === at[1]);
  if (k >= 0) return arcEndFrame(b, k);
  const k0 = b.arcs.findIndex((a) => a.a[0] === at[0] && a.a[1] === at[1]);
  return k0 === 0 ? b.birth : b.birth + 2;
};

// Kilometres travelled so far (the header's counter), along the roads and sea lanes
export const kmTravelledAt = (frame: number) => {
  let km = 0;
  for (const b of scheduled) {
    if (frame < b.birth) break;
    km = b.kmBefore + journeyProgress(b, frame) * b.countKm;
  }
  return km;
};

// The colour of an arc's journey
export const journeyColor = (j: number) => JOURNEY_COLORS[j] ?? JOURNEY_COLORS[1];

// ---------- Camera ----------
// One continuous move: a smooth curve (cubic Hermite with Catmull-Rom tangents) through each beat's
// framing. Max radius 5600: tighter than that would upscale the regional satellite texture.
const FRAME = WIDE ? 0.82 : 1; // 16:9 has less height: frame each view a little wider
// Max radius 20000: the Holy Land / Nile crop is 240 px per degree (1:1 at ~13,750; a little soft beyond)
const wide = (v: View): View => ({ ...v, radius: Math.min(20000, Math.max(200, v.radius * FRAME)) });
const shortestLon = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180;
// In the outro the camera pulls back to the whole route
const OUTRO_VIEW: View = { lon: 33.0, lat: 30.1, radius: 6000 };
// the first map beat opens with a dive from space onto the Bible lands
const SPACE_VIEW: View = { lon: 48, lat: 14, radius: 260 };

type Key = { f: number; lon: number; lat: number; logR: number };
const KEYS: Key[] = (() => {
  const raw: { f: number; v: View }[] = [{ f: 0, v: SPACE_VIEW }];
  scheduled.forEach((b, i) => {
    if (i === 0) return void raw.push({ f: Math.min(b.next - 10, b.birth + 120), v: wide(b.view) });
    raw.push({ f: (b.journey ? b.arrive : b.birth) + 10, v: wide(b.view) });
    if (b.hold) raw.push({ f: b.next - b.hold, v: wide(b.view) });
  });
  raw.push({ f: OUTRO_START + 70, v: wide(OUTRO_VIEW) });
  raw.push({ f: OUTRO_START + OUTRO_FRAMES, v: wide({ ...OUTRO_VIEW, radius: OUTRO_VIEW.radius * 0.96 }) });
  // keys must increase in time
  const keys = raw.filter((k, i) => i === 0 || k.f > raw[i - 1].f + 4);
  let lon = keys[0].v.lon;
  return keys.map(({ f, v }, k) => {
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
  if (k === 0 || k === KEYS.length - 1) return 0;
  const same = (a: Key, b: Key) => a.lon === b.lon && a.lat === b.lat && a.logR === b.logR;
  if (same(KEYS[k], KEYS[k - 1]) || same(KEYS[k], KEYS[k + 1])) return 0;
  return (KEYS[k + 1][field] - KEYS[k - 1][field]) / (KEYS[k + 1].f - KEYS[k - 1].f);
};

// ---------- Opening dive (map frames -TIMELINE_OFFSET..0) ----------
const DIVE_FROM = { dLon: 22, dLat: -14, radius: 240 };
const diveEase = Easing.bezier(0.25, 0.35, 0.2, 1);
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

// ---------- Arrival highlight: the country lifts off the globe ----------
const popEase = Easing.bezier(0.34, 1.4, 0.64, 1);
export const liftAt = (b: ScheduledBeat, frame: number) => {
  const up = interpolate(frame, [b.arrive, b.arrive + 14], [0, 1], { ...clamp, easing: popEase });
  const down = interpolate(frame, [b.next - 24, b.next - 6], [0, 1], { ...clamp, easing: ease });
  return Math.max(0, up * (1 - down));
};

// ---------- Ancient regions lifting off the map ----------
// The signature pop-up lift (as the countries in twelve-apostles), for the ancient regions and
// with no flags: each region rises off the tilted map in its own colour (Globe.tsx LiftedRegion).
// strength < 1: a gentler lift; warm: a gold glow on the rim (Galilee, home at last).
type RegionLift = { region: string; up: number; down: number; strength: number; warm?: boolean };
export const REGION_LIFTS: RegionLift[] = (() => {
  const every = beatById("every-step");
  const road = beatById("road");
  const home = beatById("home");
  // the walker enters Samaria at Ginae, Judea at Bethel
  const samaria = placeFrame(road, P.ginae as LonLat);
  const judea = placeFrame(road, P.bethel as LonLat);
  const judeaSaid = markFrame("b15", "judea", 4.7);
  return [
    // "Here is every step": the three lands of the story, one after another
    { region: "Galilee", up: every.birth + 64, down: every.next - 24, strength: 1 },
    { region: "Judea", up: every.birth + 84, down: every.next - 24, strength: 1 },
    { region: "Egypt", up: every.birth + 104, down: every.next - 24, strength: 1 },
    // 112 km on foot: each region lifts while the walker crosses it
    { region: "Galilee", up: road.birth + 4, down: samaria, strength: 1 },
    { region: "Samaria", up: samaria - 6, down: judea, strength: 1 },
    { region: "Judea", up: judea - 6, down: road.next - 22, strength: 1 },
    // home: Judea, where Archelaus ruled, gently; then Galilee as the line reaches Nazareth
    { region: "Judea", up: judeaSaid - 4, down: judeaSaid + 56, strength: 0.8 },
    { region: "Galilee", up: home.arrive - 8, down: home.next - 10, strength: 1, warm: true },
  ];
})();
export const regionLiftAt = (name: string, frame: number) => {
  let lift = 0;
  let warm = false;
  for (const l of REGION_LIFTS) {
    if (l.region !== name || frame < l.up || frame > l.down + 18) continue;
    const up = interpolate(frame, [l.up, l.up + 16], [0, 1], { ...clamp, easing: popEase });
    const down = interpolate(frame, [l.down, l.down + 16], [0, 1], { ...clamp, easing: ease });
    const v = up * (1 - down) * l.strength;
    if (v > lift) {
      lift = v;
      warm = !!l.warm;
    }
  }
  return { lift, warm };
};

// ---------- Country states ----------
export const LAND = "#2b3150";
export const GOLD = "#ffc93c";
const FILL_FRAMES = 12;
const FADE_FRAMES = 24;

type Transition = { frame: number; kind: "lit" | "faded" };
const transitions = new Map<string, Transition[]>();
scheduled.forEach((b) => {
  const add = (names: string[] | undefined, kind: Transition["kind"]) =>
    names?.forEach((name) => {
      const list = transitions.get(name) ?? [];
      list.push({ frame: b.arrive + 4, kind });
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

// ---------- The 3D shots (map-scene frames) ----------
// A beat with a `shot` is covered by that 3D shot from just before its card comes in until just
// before the next beat; the globe is hidden under it.
export type Shot = { id: string; from: number; to: number; beat: ScheduledBeat };
export const SHOTS: Shot[] = scheduled
  .filter((b) => b.shot)
  .map((b) => ({ id: b.shot!, from: b.birth - 8, to: b.next - 2, beat: b }));
export const shotAt = (frame: number) => SHOTS.find((s) => frame >= s.from && frame < s.to);

export const LAST_BEAT = last;
