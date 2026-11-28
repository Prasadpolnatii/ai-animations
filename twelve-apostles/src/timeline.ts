import { geoDistance } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { BEATS, Beat, View } from "./data";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const INTRO_FRAMES = 96;
export const TIMELINE_OFFSET = 84; // timeline fades in under the end of the intro

const TRAVEL = 20; // frames spent flying to the next beat
const SLOT = 98; // regular beat length
const MAJOR_SLOT = 120; // major beat length

export type ScheduledBeat = Beat & { index: number; travelStart: number; birth: number; next: number };

const scheduled: ScheduledBeat[] = [];
{
  let t = 0;
  BEATS.forEach((b, index) => {
    const travel = index === 0 ? 10 : TRAVEL;
    scheduled.push({ ...b, index, travelStart: t, birth: t + travel, next: 0 });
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
    if (frame >= b.birth && b.continents) n = b.continents;
  });
  return n;
};

// ---------- Camera ----------
const shortestLon = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180;

export const viewAt = (frame: number): View => {
  const i = segmentAt(frame);
  const b = scheduled[i];
  const to = b.view;
  if (i === 0 || frame >= b.birth) {
    // Gentle drift while holding a beat, so the globe never feels frozen.
    const drift = Math.max(0, frame - b.birth) * 0.012;
    return { lon: to.lon + drift, lat: to.lat, radius: to.radius };
  }
  const fromBeat = scheduled[i - 1];
  const from = {
    ...fromBeat.view,
    lon: fromBeat.view.lon + Math.max(0, b.travelStart - fromBeat.birth) * 0.012,
  };
  const t = interpolate(frame, [b.travelStart, b.birth], [0, 1], { ...clamp, easing: ease });
  const toLon = shortestLon(from.lon, to.lon);
  // Long flights pull back mid-way so the viewer keeps their bearings.
  const dist = geoDistance([from.lon, from.lat], [to.lon, to.lat]);
  const pullBack = Math.min(0.55, dist / Math.PI);
  const logR = Math.log(from.radius) + (Math.log(to.radius) - Math.log(from.radius)) * t;
  return {
    lon: from.lon + (toLon - from.lon) * t,
    lat: from.lat + (to.lat - from.lat) * t,
    radius: Math.exp(logR) * (1 - pullBack * Math.sin(Math.PI * t)),
  };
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
      list.push({ frame: b.birth + 4 + ripple, kind });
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
