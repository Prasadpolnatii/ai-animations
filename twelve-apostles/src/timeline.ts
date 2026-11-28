import { geoDistance, geoInterpolate } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { BEATS, Beat, LonLat, View } from "./data";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const INTRO_FRAMES = 96;
export const TIMELINE_OFFSET = 84; // timeline fades in under the end of the intro

const TRAVEL = 20; // frames spent flying to the next beat
const SLOT = 108; // regular beat length (room for the narration)
const MAJOR_SLOT = 120; // major beat length

// birth: the beat starts (card in, journey starts). arrive: the journey reaches its destination
// (places, flags, accents). For beats without a journey, arrive === birth.
export type ScheduledBeat = Beat & { index: number; travelStart: number; birth: number; arrive: number; next: number };

const scheduled: ScheduledBeat[] = [];
{
  let t = 0;
  BEATS.forEach((b, index) => {
    const travel = index === 0 ? 10 : TRAVEL;
    const birth = t + travel;
    scheduled.push({ ...b, index, travelStart: t, birth, arrive: birth + (b.journey ?? 0), next: 0 });
    t += b.major ? MAJOR_SLOT : SLOT;
  });
  scheduled.forEach((b, i) => {
    b.next = i < scheduled.length - 1 ? scheduled[i + 1].birth : b.travelStart + (b.major ? MAJOR_SLOT : SLOT) + 20;
  });
}
export const SCHEDULE = scheduled;

const last = scheduled[scheduled.length - 1];
export const STORY_END = last.next;
export const OUTRO_START = STORY_END;
export const OUTRO_FRAMES = 240;
export const TIMELINE_FRAMES = OUTRO_START + OUTRO_FRAMES;
export const TOTAL_FRAMES = TIMELINE_OFFSET + TIMELINE_FRAMES;

const ease = Easing.bezier(0.65, 0, 0.35, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Index of the beat whose travel has started at `frame`.
const segmentAt = (frame: number) => {
  let i = 0;
  while (i < scheduled.length - 1 && frame >= scheduled[i + 1].travelStart) i++;
  return i;
};

export const activeBeatIndex = (frame: number) => {
  let i = -1;
  scheduled.forEach((b, j) => {
    if (frame >= b.birth - 6) i = j;
  });
  return Math.max(0, i);
};

// ---------- Year counter ----------
export const yearAt = (frame: number) => {
  const i = segmentAt(frame);
  const b = scheduled[i];
  const prev = i === 0 ? b : scheduled[i - 1];
  const prevYear = prev.yearTo ?? prev.year;
  if (frame < b.birth) {
    return interpolate(frame, [b.travelStart, b.birth], [prevYear, b.year], { ...clamp, easing: ease });
  }
  if (b.yearTo !== undefined) {
    return interpolate(frame, [b.birth + 8, b.next - 14], [b.year, b.yearTo], { ...clamp, easing: ease });
  }
  return b.year;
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

const headAt = (b: ScheduledBeat, frame: number): LonLat => {
  const arcs = b.arcs ?? [];
  const segs = segmentProgress(b, frame);
  let k = segs.findIndex((t) => t < 1);
  if (k === -1) k = arcs.length - 1;
  return geoInterpolate(arcs[k][0], arcs[k][1])(segs[k]) as LonLat;
};

// The frame at which the journey reaches the end of segment k (a place pops there)
export const segmentEndFrame = (b: ScheduledBeat, k: number) => {
  if (!b.journey) return b.birth;
  for (let f = b.birth; f <= b.arrive; f++) if (segmentProgress(b, f)[k] >= 1) return f;
  return b.arrive;
};

// Zoom while riding: short trips close in, long ones pull back to show the way.
const rideRadius = (b: Beat) => {
  const total = segLengths(b).reduce((a, c) => a + c, 0);
  return Math.min(1900, Math.max(700, 600 / Math.max(total, 0.01)));
};

// ---------- Camera ----------
const shortestLon = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180;
const SETTLE = 16; // frames from the arrival point into the beat's framing
const DRIFT = 0.012; // degrees per frame while holding

const lerpView = (from: View, to: View, t: number, pullBack = 0): View => {
  const toLon = shortestLon(from.lon, to.lon);
  const logR = Math.log(from.radius) + (Math.log(to.radius) - Math.log(from.radius)) * t;
  return {
    lon: from.lon + (toLon - from.lon) * t,
    lat: from.lat + (to.lat - from.lat) * t,
    radius: Math.exp(logR) * (1 - pullBack * Math.sin(Math.PI * t)),
  };
};

const settledAt = (b: ScheduledBeat) => (b.journey ? b.arrive + SETTLE : b.birth);

// Where the beat's camera is once it is holding (with drift)
const holdView = (b: ScheduledBeat, frame: number): View => ({
  ...b.view,
  lon: b.view.lon + Math.max(0, frame - settledAt(b)) * DRIFT,
});

// Where the camera starts the beat: the route's origin when it rides a journey
const startView = (b: ScheduledBeat): View =>
  b.journey && b.arcs?.length ? { lon: b.arcs[0][0][0], lat: b.arcs[0][0][1], radius: rideRadius(b) } : b.view;

export const viewAt = (frame: number): View => {
  const i = segmentAt(frame);
  const b = scheduled[i];
  // 1. Travel: from the previous beat's hold to this beat's start
  if (i > 0 && frame < b.birth) {
    const from = holdView(scheduled[i - 1], b.travelStart);
    const to = startView(b);
    const t = interpolate(frame, [b.travelStart, b.birth], [0, 1], { ...clamp, easing: ease });
    const pullBack = Math.min(0.55, geoDistance([from.lon, from.lat], [to.lon, to.lat]) / Math.PI);
    return lerpView(from, to, t, pullBack);
  }
  if (b.journey && b.arcs?.length) {
    // 2. Journey: ride with the head of the route
    if (frame < b.arrive) {
      const [lon, lat] = headAt(b, frame);
      return { lon, lat, radius: rideRadius(b) };
    }
    // 3. Settle into the beat's framing
    if (frame < b.arrive + SETTLE) {
      const [lon, lat] = headAt(b, b.arrive);
      const t = interpolate(frame, [b.arrive, b.arrive + SETTLE], [0, 1], { ...clamp, easing: ease });
      return lerpView({ lon, lat, radius: rideRadius(b) }, b.view, t);
    }
  }
  // 4. Hold, with a gentle drift so the globe never feels frozen
  return holdView(b, frame);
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
