import { Easing, interpolate } from "remotion";

export type LonLat = [number, number];
export type Camera = { lon: number; lat: number; zoom: number };

/** Web-mercator in unit space [0,1]. */
export const mx = (lon: number) => (lon + 180) / 360;
export const my = (lat: number) => {
  const r = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};
export const unx = (x: number) => x * 360 - 180;
export const uny = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

export type Projector = (p: LonLat) => [number, number];

export const makeProjector = (cam: Camera, width: number, height: number): Projector => {
  const size = 256 * Math.pow(2, cam.zoom);
  const cx = mx(cam.lon);
  const cy = my(cam.lat);
  return ([lon, lat]) => [(mx(lon) - cx) * size + width / 2, (my(lat) - cy) * size + height / 2];
};

/** Great-circle distance in km. */
export const distanceKm = (a: LonLat, b: LonLat) => {
  const R = 6371;
  const toR = Math.PI / 180;
  const dLat = (b[1] - a[1]) * toR;
  const dLon = (b[0] - a[0]) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * toR) * Math.cos(b[1] * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export type CamKey = Camera & { t: number; ease?: (x: number) => number };

/**
 * Camera move through keyframes (frames). Big zoom changes keep the
 * destination fixed on screen while zooming (like Google Earth), instead of
 * the sickening "slide then zoom" you get from naive interpolation.
 */
export const cameraAt = (frame: number, keys: CamKey[]): Camera => {
  if (frame <= keys[0].t) return keys[0];
  const last = keys[keys.length - 1];
  if (frame >= last.t) return last;
  let i = 0;
  while (keys[i + 1].t < frame) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const ease = b.ease ?? Easing.bezier(0.45, 0, 0.2, 1);
  const s = ease(interpolate(frame, [a.t, b.t], [0, 1]));
  const zoom = a.zoom + (b.zoom - a.zoom) * s;
  const ax = mx(a.lon), ay = my(a.lat), bx = mx(b.lon), by = my(b.lat);
  let w = s;
  if (Math.abs(b.zoom - a.zoom) > 0.4) {
    const S0 = Math.pow(2, a.zoom), S1 = Math.pow(2, b.zoom), S = Math.pow(2, zoom);
    w = b.zoom > a.zoom ? (1 - S0 / S) / (1 - S0 / S1) : (1 / S0 - 1 / S) / (1 / S0 - 1 / S1);
    w = Math.max(0, Math.min(1, w));
  }
  return { lon: unx(ax + (bx - ax) * w), lat: uny(ay + (by - ay) * w), zoom };
};

/** GeoJSON (Multi)Polygon/LineString features -> SVG path in screen space. */
type Geom = { type: string; coordinates: unknown };
export const pathFor = (geoms: Geom[], project: Projector, closed: boolean, minSeg = 0.6) => {
  let d = "";
  const ring = (pts: number[][]) => {
    let lx = Infinity, ly = Infinity;
    pts.forEach((p, i) => {
      const [x, y] = project(p as LonLat);
      if (i > 0 && i < pts.length - 1 && Math.abs(x - lx) + Math.abs(y - ly) < minSeg) return;
      d += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      lx = x; ly = y;
    });
    if (closed) d += "Z";
  };
  for (const g of geoms) {
    const c = g.coordinates as number[][][][] | number[][][] | number[][];
    if (g.type === "Polygon") (c as number[][][]).forEach(ring);
    else if (g.type === "MultiPolygon") (c as number[][][][]).forEach((p) => p.forEach(ring));
    else if (g.type === "LineString") ring(c as number[][]);
    else if (g.type === "MultiLineString") (c as number[][][]).forEach(ring);
  }
  return d;
};

export const PLACES = {
  rome: [12.4964, 41.9028] as LonLat,
  jerusalem: [35.2316, 31.7781] as LonLat,
  nazareth: [35.3035, 32.6996] as LonLat,
  capernaum: [35.5753, 32.8807] as LonLat,
  caesarea: [34.8925, 32.5000] as LonLat,
  templeMount: [35.2354, 31.7781] as LonLat,
  golgotha: [35.2296, 31.7784] as LonLat,
  mountOfOlives: [35.2445, 31.7785] as LonLat,
  herodsPalace: [35.2285, 31.7760] as LonLat,
  gethsemane: [35.2398, 31.7794] as LonLat,
  bethany: [35.2615, 31.7712] as LonLat,
};
