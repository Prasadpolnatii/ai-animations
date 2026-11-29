import { geoDistance, geoInterpolate } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { LonLat, P } from "./data";
import { DEEP_OUT, OVERBOARD_SPLASH_DELAY, STORM_IN, STORM_OUT, beatById, journeyProgress, markFrames } from "./timeline";

// Where everyone is, frame by frame (map-scene frames): the ship, the storm, Jonah, the fish.
// Everything on the globe (and the "km from Nineveh" counter) reads from here.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.35, 1);
const R_EARTH = 6371;

const B = {
  joppa: beatById("joppa"),
  tarshish: beatById("tarshish"),
  storm: beatById("storm"),
  overboard: beatById("overboard"),
  fish: beatById("fish"),
  dryland: beatById("dryland"),
  went: beatById("went"),
};

// ---------- The ship: Joppa, west along the great circle towards Tarshish ----------
const HARBOUR: LonLat = [34.3, 32.12]; // moored off Joppa, clear of the coast at the close-up
const route = geoInterpolate(HARBOUR, P.tarshish);
export const STORM_FRACTION = 0.115; // the storm strikes ~440 km out (the text doesn't say where)
export const STORM_AT = route(STORM_FRACTION) as LonLat;

export const SPLASH = B.overboard.birth + OVERBOARD_SPLASH_DELAY; // he hits the water (= the cut back from the 3D storm)
const SAIL_START = B.joppa.arrive + 70;
const SAIL_AT_STORM = B.storm.birth + 34;

export const shipAt = (f: number): { at: LonLat; visible: number; moving: boolean } => {
  const visible =
    interpolate(f, [B.joppa.arrive - 6, B.joppa.arrive + 10], [0, 1], clamp) *
    interpolate(f, [SPLASH + 40, SPLASH + 110], [1, 0], clamp);
  let p = interpolate(f, [SAIL_START, SAIL_AT_STORM], [0, STORM_FRACTION], { ...clamp, easing: Easing.bezier(0.4, 0, 0.6, 1) });
  // after he is thrown over, the ship sails on west, out of the story
  p += interpolate(f, [SPLASH + 10, SPLASH + 110], [0, 0.03], { ...clamp, easing: Easing.in(Easing.quad) });
  return { at: route(p) as LonLat, visible, moving: f > SAIL_START && (f < SAIL_AT_STORM || f > SPLASH + 10) };
};

// ---------- The storm over the ship ----------
// 0..1 cover: it rolls in over the storm beat's opening, is full through the 3D insert, then clears.
export const stormAt = (f: number) => {
  const roll = interpolate(f, [B.storm.birth - 12, STORM_IN - 4], [0, 1], { ...clamp, easing: ease });
  const clear = interpolate(f, [SPLASH - 6, SPLASH + 40], [0, 1], { ...clamp, easing: ease }); // clearing as we come back
  // diving: the white rush of cloud into the cut to 3D (and only then)
  const diving = interpolate(f, [STORM_IN - 14, STORM_IN, STORM_OUT - 1, STORM_OUT], [0, 1, 1, 0], clamp);
  return { cover: roll * (1 - clear), clearing: clear, diving };
};

// Lightning on the globe (before the cut to 3D): frames relative to the storm beat
const GLOBE_STRIKES = [14, 27];
export const globeFlashAt = (f: number) => {
  let v = 0;
  for (const s of GLOBE_STRIKES) {
    const i = f - (B.storm.birth + s);
    if (i >= 0 && i < 6) v = Math.max(v, [1, 0.3, 0.85, 0.2, 0.5, 0.1][i]);
  }
  return v;
};

// ---------- The great fish ----------
const FISH_FROM = [27.4, 33.55] as LonLat; // in from the open sea to the west
const SWALLOW = DEEP_OUT - 20; // seen underwater; back on the globe the fish is already circling
const RELEASE = B.dryland.birth + 64;
// It stops just off the coast (which runs ~34.95 E here) to let him go
const OFFSHORE: LonLat = [34.72, 32.86];

const along = (a: LonLat, b: LonLat, t: number) => geoInterpolate(a, b)(t) as LonLat;

// Returns position, how visible the shadow is, and whether it is breaking the surface
export const fishAt = (f: number): { at: LonLat; visible: number; surface: number; heading: LonLat } => {
  if (f < SWALLOW) {
    const t = interpolate(f, [SPLASH + 20, SWALLOW], [0, 1], { ...clamp, easing: ease });
    const at = along(FISH_FROM, STORM_AT, t);
    return { at, visible: interpolate(f, [SPLASH + 20, SPLASH + 50], [0, 1], clamp), surface: interpolate(f, [SWALLOW - 8, SWALLOW], [0, 1], clamp), heading: STORM_AT };
  }
  if (f < B.dryland.birth + 6) {
    // holding under the surface: a slow lazy circle, three days and three nights
    const a = ((f - SWALLOW) / 150) * Math.PI * 2 - Math.PI / 2;
    const r = 0.28;
    const c: LonLat = [STORM_AT[0], STORM_AT[1] + r];
    const at: LonLat = [c[0] + r * Math.cos(a) * 1.2, c[1] + r * Math.sin(a)];
    const ahead: LonLat = [c[0] + r * Math.cos(a + 0.35) * 1.2, c[1] + r * Math.sin(a + 0.35)];
    return { at, visible: 1, surface: interpolate(f, [SWALLOW, SWALLOW + 14], [1, 0], clamp), heading: ahead };
  }
  if (f < RELEASE + 8) {
    // to the coast; it stops just offshore (it never crosses onto land) and lets him go
    const t = interpolate(f, [B.dryland.birth + 6, RELEASE], [0, 1], { ...clamp, easing: ease });
    return { at: along(STORM_AT, OFFSHORE, t), visible: 1, surface: interpolate(f, [RELEASE - 6, RELEASE], [0, 1], clamp), heading: P.shore };
  }
  // he is out; the fish stays nose to the shore, its body out in the sea behind it, and dives:
  // it sinks out of sight back into the Mediterranean (it never crosses onto the land)
  return {
    at: OFFSHORE,
    visible: interpolate(f, [RELEASE + 8, RELEASE + 38], [1, 0], { ...clamp, easing: Easing.in(Easing.quad) }),
    surface: interpolate(f, [RELEASE + 8, RELEASE + 20], [1, 0], clamp),
    heading: P.shore as LonLat,
  };
};
export const SWALLOW_FRAME = SWALLOW;
export const RELEASE_FRAME = RELEASE;
// He is "in the deep" from the swallow until the fish sets off for the coast
export const DEEP_END = B.dryland.birth + 6;
export const DAYS_START = B.fish.birth + markFrames("b05", "three", 2.1);
export const DAYS_END = B.fish.next - 8;

// ---------- Jonah ----------
export const jonahAt = (f: number): LonLat => {
  if (f < B.joppa.birth) return P.gathHepher as LonLat;
  if (f < SAIL_START) return along(P.gathHepher, P.joppa, journeyProgress(B.joppa, f));
  if (f < SPLASH) return shipAt(f).at;
  if (f < SWALLOW) return STORM_AT;
  if (f < RELEASE) return fishAt(f).at;
  if (f < B.went.birth) return P.shore as LonLat;
  return along(P.shore, P.nineveh, journeyProgress(B.went, f));
};

export const kmFromNineveh = (f: number) => geoDistance(jonahAt(f), P.nineveh) * R_EARTH;

