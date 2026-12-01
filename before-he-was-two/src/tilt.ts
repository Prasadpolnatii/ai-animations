import type { GeoProjection, GeoStream } from "d3-geo";
import { geoTransform } from "d3-geo";
import { Easing, interpolate } from "remotion";
import { WIDE, beatById } from "./timeline";

// The 3D map camera. On a few beats the flat, top-down map tilts back into perspective (about 40
// degrees) with a slow orbit, like a camera on a crane. The tilt is one perspective transform (a
// homography) applied after the globe's projection: the satellite shader undoes it per pixel, and
// every vector layer (routes, regions, shores) goes through it point by point, so all of them sit
// on the same tilted ground. Straight lines stay straight under a homography, so the vector layers
// stay exact. Labels and pins are placed at their tilted points but stay upright.

const PITCH = (40 * Math.PI) / 180;
export const TILT_DISTANCE = 1800; // camera distance in px: the strength of the perspective
const RAMP = 48; // frames to tilt in (and out, while a shot covers the map)

type Window = { beat: string; yaw: [number, number]; zoom: [number, number]; hold?: boolean };
// yaw in degrees (start, end) across the beat; zoom makes up for the foreshortening
const WINDOWS: Window[] = [
  { beat: "road", yaw: [-7, 6], zoom: [1.3, 1.38] }, // Nazareth to Bethlehem, down the ridge
  { beat: "temple", yaw: [6, -5], zoom: [1.1, 1.14] }, // Bethlehem and Jerusalem
  { beat: "herod", yaw: [-6, 5], zoom: [1.12, 1.18] }, // Herod's order over Bethlehem
  { beat: "home", yaw: [8, -3], zoom: [1.0, 0.88], hold: true }, // the whole journey, pulling back
];

export type Tilt = { pitch: number; yaw: number; zoom: number; amount: number };
export const FLAT: Tilt = { pitch: 0, yaw: 0, zoom: 1, amount: 0 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.bezier(0.45, 0, 0.25, 1);
const rad = (d: number) => (d * Math.PI) / 180;

export const tiltAt = (frame: number): Tilt => {
  for (const w of WINDOWS) {
    const b = beatById(w.beat);
    const end = w.hold ? Infinity : b.next + 8 + RAMP;
    if (frame < b.birth || frame >= end) continue;
    const ramp = interpolate(frame, [b.birth, b.birth + RAMP], [0, 1], { ...clamp, easing: inOut });
    const out = w.hold ? 0 : interpolate(frame, [b.next + 8, b.next + 8 + RAMP], [0, 1], clamp);
    const amount = ramp * (1 - out);
    const k = interpolate(frame, [b.birth, b.next], [0, 1], { ...clamp, easing: inOut });
    return {
      pitch: PITCH * amount,
      yaw: rad(w.yaw[0] + (w.yaw[1] - w.yaw[0]) * k) * amount,
      zoom: 1 + (w.zoom[0] + (w.zoom[1] - w.zoom[0]) * k - 1) * amount,
      amount,
    };
  }
  return FLAT;
};

export type Homography = {
  tilt: Tilt;
  fwd: (x: number, y: number) => [number, number];
  // the part of the flat map safely in front of the camera (null: no tilt, nothing to clip)
  extent: [[number, number], [number, number]] | null;
};

// Flat screen point -> tilted screen point, pivoting on the globe's centre (cx, cy)
export const homography = (t: Tilt, cx: number, cy: number, D = TILT_DISTANCE): Homography => {
  const c = Math.cos(t.pitch);
  const s = Math.sin(t.pitch);
  const yc = Math.cos(t.yaw);
  const ys = Math.sin(t.yaw);
  const z = t.zoom;
  const fwd = (x: number, y: number): [number, number] => {
    const u = (x - cx) * z;
    const v = (y - cy) * z;
    const u1 = u * yc - v * ys;
    const v1 = u * ys + v * yc;
    const w = D - v1 * s;
    return [cx + (D * u1) / w, cy + (D * v1 * c) / w];
  };
  let extent: Homography["extent"] = null;
  if (s > 0.02) {
    const U = 4500;
    const vb = Math.min(1e5, ((0.85 * D) / (s * z) - U * Math.abs(ys)) / yc);
    extent = [
      [cx - U, cy - 1e5],
      [cx + U, cy + vb],
    ];
  }
  return { tilt: t, fwd, extent };
};

// A d3 projection that draws through the tilt (call it for points; geoPath uses its stream)
export const tiltProjection = (flat: GeoProjection, H: Homography): GeoProjection => {
  if (!H.extent) return flat;
  flat.clipExtent(H.extent);
  const tilted = ((p: [number, number]) => {
    const xy = flat(p);
    return xy ? H.fwd(xy[0], xy[1]) : null;
  }) as unknown as GeoProjection;
  const through = geoTransform({
    point(this: { stream: GeoStream }, x: number, y: number) {
      const [X, Y] = H.fwd(x, y);
      this.stream.point(X, Y);
    },
  });
  (tilted as unknown as { stream: (s: GeoStream) => GeoStream }).stream = (s: GeoStream) => flat.stream(through.stream(s));
  return tilted;
};

// How much the tilt is on (0..1) at a map frame, and the stem height for the pins
export const STEM_BASE = WIDE ? 30 : 34;
export const stemFor = (t: Tilt) => STEM_BASE + 56 * t.amount;
