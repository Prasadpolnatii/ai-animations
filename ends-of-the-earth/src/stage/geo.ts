// Places on a sphere, and the frame each close-up "site" is drawn in. Distances are kilometres.
export const R = 6371.0088;
export type V3 = [number, number, number];
export type LatLon = [number, number];

export const rad = (d: number) => (d * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));

export const PLACES = {
  jerusalem: [31.778, 35.2354],
  rapa: [-27.605, -144.335],
  ahurei: [-27.6205, -144.3335],
  antioch: [36.2, 36.16],
  rome: [41.89, 12.48],
  london: [51.5, -0.1],
  rio: [-22.95, -43.1],
  tahiti: [-17.52, -149.5],
} satisfies Record<string, LatLon>;
/** The exact far side of the planet from Jerusalem. */
export const FAR_SIDE: LatLon = [-PLACES.jerusalem[0], PLACES.jerusalem[1] - 180];

/** Earth-fixed unit vector: x through 0N 0E, z through the north pole. */
export const dirOf = ([lat, lon]: LatLon): V3 => {
  const c = Math.cos(rad(lat));
  return [c * Math.cos(rad(lon)), c * Math.sin(rad(lon)), Math.sin(rad(lat))];
};
export const latLonOf = (d: V3): LatLon => [deg(Math.asin(Math.max(-1, Math.min(1, d[2] / len(d))))), deg(Math.atan2(d[1], d[0]))];

export type Basis = { e: V3; u: V3; n: V3 };
export const basisAt = ([lat, lon]: LatLon): Basis => {
  const [sa, ca, so, co] = [Math.sin(rad(lat)), Math.cos(rad(lat)), Math.sin(rad(lon)), Math.cos(rad(lon))];
  return { e: [-so, co, 0], u: [ca * co, ca * so, sa], n: [-sa * co, -sa * so, ca] };
};

export const distanceKm = (a: LatLon, b: LatLon) => {
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, h)));
};

/** Point a share t of the way along the great circle from a to b. */
export const along = (a: LatLon, b: LatLon, t: number): LatLon => {
  const [p, q] = [dirOf(a), dirOf(b)];
  const w = Math.acos(Math.max(-1, Math.min(1, dot(p, q))));
  if (w < 1e-7) return a;
  return latLonOf(add(mul(p, Math.sin((1 - t) * w) / Math.sin(w)), q, Math.sin(t * w) / Math.sin(w)));
};

/** A close-up site: x east, y up, z south, in kilometres from a point on the ground. */
export class Site {
  readonly b: Basis;
  constructor(readonly key: "j" | "r", readonly at: LatLon) {
    this.b = basisAt(at);
  }
  turn(v: V3): V3 {
    return [dot(v, this.b.e), dot(v, this.b.u), -dot(v, this.b.n)];
  }
  point(at: LatLon, altitude = 0): V3 {
    const p = this.turn(mul(dirOf(at), R + altitude));
    return [p[0], p[1] - R, p[2]];
  }
  /** Column-major 3x3 that turns site directions back into Earth-fixed ones. */
  get toEarth(): number[] {
    const { e, u, n } = this.b;
    return [...e, ...u, -n[0], -n[1], -n[2]];
  }
}
export const SITES = { j: new Site("j", PLACES.jerusalem as LatLon), r: new Site("r", PLACES.rapa as LatLon) };

/**
 * Where the camera is: `dist` km from a target on the map, looking along compass bearing `az`,
 * sitting `el` degrees above the target's horizon (90 = straight overhead).
 */
export type Cam = { lat: number; lon: number; h: number; dist: number; az: number; el: number; roll: number; fov: number; panX: number; panY: number };

export type View = { eye: V3; f: V3; r: V3; u: V3; altitude: number; fov: number; panX: number; panY: number };
export const viewOf = (site: Site, c: Cam): View => {
  const at: LatLon = [c.lat, c.lon];
  const b = basisAt(at);
  const [az, el, ro] = [rad(c.az), rad(c.el), rad(c.roll)];
  const ahead = add(mul(b.e, Math.sin(az)), b.n, Math.cos(az));
  const target = mul(b.u, R + c.h);
  const eye = add(add(target, ahead, -c.dist * Math.cos(el)), b.u, c.dist * Math.sin(el));
  const f = norm(add(mul(ahead, Math.cos(el)), b.u, -Math.sin(el)));
  const up = add(mul(b.u, Math.cos(el)), ahead, Math.sin(el));
  const r0 = norm(cross(f, up));
  const u0 = cross(r0, f);
  const r = add(mul(r0, Math.cos(ro)), u0, Math.sin(ro));
  const u = cross(r, f);
  const e = site.turn(eye);
  return { eye: [e[0], e[1] - R, e[2]], f: site.turn(f), r: site.turn(r), u: site.turn(u), altitude: len(eye) - R, fov: c.fov, panX: c.panX, panY: c.panY };
};

/** Screen position (0..1, y down) of a site-frame point, or null when it is behind the camera or the planet. */
export const project = (v: View, p: V3, aspect: number, slack = 0): { x: number; y: number; depth: number } | null => {
  const q = add(p, v.eye, -1);
  const z = dot(q, v.f);
  if (z <= 0) return null;
  const c: V3 = [v.eye[0], v.eye[1] + R, v.eye[2]];
  const d = norm(q);
  const b = dot(c, d);
  const disc = b * b - (dot(c, c) - (R - slack) ** 2);
  if (disc > 0 && -b - Math.sqrt(disc) > 0 && -b - Math.sqrt(disc) < len(q) - 1) return null;
  const t = Math.tan(rad(v.fov) / 2);
  return { x: 0.5 + (dot(q, v.r) / z / t / aspect) / 2 + v.panX / 2, y: 0.5 - (dot(q, v.u) / z / t) / 2 - v.panY / 2, depth: z };
};
