import { geoInterpolate } from "d3-geo";
import { interpolate } from "remotion";
import { LonLat, P } from "./data";
import { SCHEDULE, beatById, segmentProgress } from "./timeline";

// Where the family is, frame by frame (map-scene frames): the head of the route, which the
// lantern follows. (The engine's names, paulAt etc., are kept so the shared globe works as is.)

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const paulAt = (f: number): LonLat => {
  let at = P.nazareth as LonLat;
  for (const b of SCHEDULE) {
    if (f < b.birth) break;
    // the dashed tradition leg is a "maybe": the lantern stays at the Delta
    if (!b.arcs.length || !b.arcs.some((a) => a.counted)) continue;
    const seg = segmentProgress(b, f);
    let k = seg.findIndex((t) => t < 1);
    if (k < 0) k = seg.length - 1;
    const arc = b.arcs[k];
    at = geoInterpolate(arc.a, arc.b)(seg[k]) as LonLat;
  }
  return at;
};

export const paulMode = (): "land" | "sea" => "land";

// The lantern shows from the road to Bethlehem on
export const paulVisible = (f: number) => interpolate(f, [beatById("road").birth - 6, beatById("road").birth + 8], [0, 1], clamp);

// Herod's order: the map dims (no violence shown)
export const dimAt = (f: number) => {
  const b = beatById("herod");
  return interpolate(f, [b.birth + 20, b.birth + 40, b.next - 16, b.next], [0, 1, 1, 0], clamp);
};
