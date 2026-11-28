import { geoDistance } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { BEATS, Beat, View } from "./data";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const INTRO_FRAMES = 96;
export const TIMELINE_OFFSET = 84; // timeline fades in under the end of the intro

const TRAVEL = 20; // frames spent flying to the next beat
const SLOT = 62; // regular beat length
const MAJOR_SLOT = 84; // major beat length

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

// ---------- Country colours ----------
export const LAND = "#2b3150";
export const GOLD = "#ffc93c";
export const FADED = "#6e5b35";
const FILL_FRAMES = 9; // quick, so a half-filled country never reads as the "faded" colour

type Transition = { frame: number; color: string };
const transitions = new Map<string, Transition[]>();
scheduled.forEach((b, j) => {
  const add = (names: string[] | undefined, color: string) =>
    names?.forEach((name, k) => {
      const list = transitions.get(name) ?? [];
      // Large groups ripple in rather than switching all at once.
      list.push({ frame: b.birth + 4 + (b.lit && b.lit.length > 10 ? Math.round(Math.min(k, 24) * 0.6) : 0), color });
      transitions.set(name, list);
    });
  add(b.lit, GOLD);
  add(b.faded, FADED);
  void j;
});

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
};

export const countryColor = (name: string, frame: number) => {
  const list = transitions.get(name);
  let color = LAND;
  let flash = 0;
  if (!list) return { color, flash };
  for (const tr of list) {
    if (frame < tr.frame) break;
    const t = Math.min(1, (frame - tr.frame) / FILL_FRAMES);
    color = t >= 1 ? tr.color : mix(color.startsWith("#") ? color : LAND, tr.color, t);
    flash = tr.color === GOLD ? interpolate(frame - tr.frame, [0, 6, 30], [0, 1, 0], clamp) : 0;
  }
  return { color, flash };
};
