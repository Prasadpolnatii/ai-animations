import { geoInterpolate } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { LonLat, P } from "./data";
import { SCHEDULE, STORM_IN, STORM_OUT, WRECK_IN, WRECK_OUT, beatById, journeyProgress, markFrame, segmentProgress } from "./timeline";

// Where Paul (and his ship) is, frame by frame (map-scene frames), plus the story's moments on
// the globe: the light on the Damascus road, the earthquake, the storm, the fire on Malta.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.35, 1);

// ---------- Paul: the head of the route ----------
export const paulAt = (f: number): LonLat => {
  let at = P.jerusalem as LonLat;
  for (const b of SCHEDULE) {
    if (f < b.birth || !b.arcs.length) {
      if (f < b.birth) break;
      continue;
    }
    const seg = segmentProgress(b, f);
    let k = seg.findIndex((t) => t < 1);
    if (k < 0) k = seg.length - 1;
    const arc = b.arcs[k];
    at = geoInterpolate(arc.a, arc.b)(seg[k]) as LonLat;
  }
  return at;
};
// How he is travelling right now (the leg at the head of the route)
export const paulMode = (f: number): "land" | "sea" => {
  let mode: "land" | "sea" = "land";
  for (const b of SCHEDULE) {
    if (f < b.birth) break;
    if (!b.arcs.length) continue;
    const seg = segmentProgress(b, f);
    let k = seg.findIndex((t) => t < 1);
    if (k < 0) k = seg.length - 1;
    mode = b.arcs[k].mode;
  }
  return mode;
};
// The traveller's dot shows from the hunter beat on (not during the overview)
export const paulVisible = (f: number) => interpolate(f, [beatById("hunter").birth, beatById("hunter").birth + 12], [0, 1], clamp);

// ---------- The grain ship on the map: Caesarea to Crete, the storm, Malta; then on to Italy ----------
const B = {
  soldiers: beatById("soldiers"),
  grain: beatById("grainship"),
  storm: beatById("storm"),
  four: beatById("four"),
  survived: beatById("survived"),
  rome: beatById("rome"),
};
// The storm struck after Fair Havens, off the south of Crete (Acts 27:13-14)
export const STORM_AT: LonLat = [23.1, 34.7];
const MALTA_OFF: LonLat = [14.62, 35.84]; // just off the bay where it ran aground

export const shipAt = (f: number): { at: LonLat; visible: number } => {
  // aboard from Caesarea to the wreck; then the next ship, Malta to Puteoli (Acts 28:11-13)
  const first =
    interpolate(f, [B.grain.birth - 4, B.grain.birth + 10], [0, 1], clamp) * interpolate(f, [WRECK_IN - 2, WRECK_IN], [1, 0], clamp);
  const second = interpolate(f, [B.rome.birth - 2, B.rome.birth + 10], [0, 1], clamp) * interpolate(f, [B.rome.arrive - 22, B.rome.arrive - 8], [1, 0], clamp);
  if (f < B.storm.birth) return { at: paulAt(f), visible: first };
  if (f < B.four.birth) {
    // out from Fair Havens into the storm
    const t = interpolate(f, [B.storm.birth, STORM_IN], [0, 1], { ...clamp, easing: ease });
    return { at: geoInterpolate(P.fairHavens as LonLat, STORM_AT)(t) as LonLat, visible: first };
  }
  if (f < B.rome.birth) {
    // back from the storm: drifting in towards Malta
    const t = interpolate(f, [B.four.birth, WRECK_IN], [0.9, 1], clamp);
    return { at: geoInterpolate(STORM_AT, MALTA_OFF)(t) as LonLat, visible: first };
  }
  // the second ship only while he is at sea (he walks the Via Appia from Puteoli)
  const atSea = [0, 4, 8].reduce((m, d) => Math.min(m, paulMode(f - d) === "sea" ? 1 : 0), 1);
  return { at: paulAt(f), visible: second * atSea };
};

// ---------- The storm on the globe ----------
export const stormAt = (f: number) => {
  const roll = interpolate(f, [B.storm.birth - 6, STORM_IN - 4], [0, 1], { ...clamp, easing: ease });
  const clear = interpolate(f, [STORM_OUT - 2, STORM_OUT + 50], [0, 1], { ...clamp, easing: ease });
  const diving = interpolate(f, [STORM_IN - 14, STORM_IN, STORM_OUT - 1, STORM_OUT], [0, 1, 1, 0], clamp);
  return { cover: roll * (1 - clear), clearing: clear, diving };
};
const GLOBE_STRIKES = [10, 24];
export const globeFlashAt = (f: number) => {
  let v = 0;
  for (const s of GLOBE_STRIKES) {
    const i = f - (B.storm.birth + s);
    if (i >= 0 && i < 6) v = Math.max(v, [1, 0.3, 0.85, 0.2, 0.5, 0.1][i]);
  }
  return v;
};
// The storm is centred on the ship until the cut to 3D
export const stormCentre = (f: number): LonLat => (f < STORM_IN ? shipAt(f).at : STORM_AT);

// ---------- The Damascus road: a blinding light, then three days blind ----------
export const LIGHT_FRAME = markFrame("b02", "blinding");
export const BLIND_FROM = markFrame("b02", "he");
export const BLIND_TO = beatById("basket").birth + 4;
export const lightAt = (f: number) => interpolate(f, [LIGHT_FRAME - 4, LIGHT_FRAME + 2, LIGHT_FRAME + 26, LIGHT_FRAME + 60], [0, 1, 0.75, 0], clamp);
export const blindAt = (f: number) =>
  interpolate(f, [BLIND_FROM - 4, BLIND_FROM + 14, BLIND_TO - 14, BLIND_TO], [0, 1, 1, 0], { ...clamp, easing: ease });

// ---------- Philippi: the earthquake shakes the map ----------
export const QUAKE_FRAME = markFrame("b06", "then");
export const quakeAt = (f: number): [number, number] => {
  const i = f - QUAKE_FRAME;
  if (i < 0 || i > 54) return [0, 0];
  const a = 20 * Math.exp(-i / 16);
  return [a * Math.sin(i * 2.7) * Math.cos(i * 0.9), a * 0.7 * Math.sin(i * 3.4 + 1)];
};

// ---------- Malta: the fire on the beach (the viper) ----------
export const FIRE_FROM = beatById("survived").birth + 30;
export const FIRE_TO = beatById("rome").birth;
export const VIPER_FRAME = markFrame("b12", "then", 0) + 12;
export const fireAt = (f: number) => interpolate(f, [FIRE_FROM, FIRE_FROM + 24, FIRE_TO - 20, FIRE_TO], [0, 1, 1, 0], clamp);
export const MALTA_SHORE: LonLat = [14.41, 35.95];

// The wreck happens off Malta's coast; foam rings when we come back from the 3D shot
export const WRECK_SPLASH = WRECK_OUT;
export const WRECK_START = WRECK_IN;

export const journeyDone = (id: string, f: number) => journeyProgress(beatById(id), f) >= 1;
