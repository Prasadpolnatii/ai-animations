import { Camera, mx, my } from "./geo";

/**
 * Sentinel-2 cloudless 2016 by EOX IT Services GmbH (CC BY 4.0), Web Mercator tiles.
 * Downloaded ahead of the render by scripts/fetch_sat.tsx into public/sat/{z}/{x}/{y}.jpg.
 */
export const SAT_URL = (z: number, x: number, y: number) =>
  `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`;
export const SAT_CREDIT = "Sentinel-2 cloudless 2016 · EOX IT Services GmbH · contains modified Copernicus Sentinel data";
export const SAT_MIN_Z = 3;
/** 10 m imagery: level 14 is the sharpest level that still adds detail. */
export const SAT_MAX_Z = 14;

export type SatTile = { z: number; x: number; y: number; left: number; top: number; size: number };
export type SatLayer = { z: number; opacity: number; tiles: SatTile[] };

/** Extra screen area covered so a slight rotation or shake never shows an edge. */
const MARGIN = 1.22;

const tilesAt = (cam: Camera, z: number, w: number, h: number): SatTile[] => {
  const n = 2 ** z;
  const size = 256 * 2 ** (cam.zoom - z);
  const cx = mx(cam.lon) * n, cy = my(cam.lat) * n;
  const hw = (w * MARGIN) / 2 / size, hh = (h * MARGIN) / 2 / size;
  const out: SatTile[] = [];
  for (let y = Math.max(0, Math.floor(cy - hh)); y <= Math.min(n - 1, Math.floor(cy + hh)); y++) {
    for (let xx = Math.floor(cx - hw); xx <= Math.floor(cx + hw); xx++) {
      const x = ((xx % n) + n) % n;
      out.push({ z, x, y, left: w / 2 + (xx - cx) * size, top: h / 2 + (y - cy) * size, size });
    }
  }
  return out;
};

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The tile layers for one frame: the level just below the camera zoom,
 * cross-faded into the next sharper level as the camera dives (Google Earth style).
 */
export const satLayers = (cam: Camera, w = 1920, h = 1080): SatLayer[] => {
  const z0 = Math.min(SAT_MAX_Z, Math.max(SAT_MIN_Z, Math.floor(cam.zoom)));
  const z1 = z0 + 1;
  const fine = z1 > SAT_MAX_Z ? 0 : smoothstep(0.15, 0.85, cam.zoom - z0);
  const layers: SatLayer[] = [];
  if (fine < 1) layers.push({ z: z0, opacity: 1, tiles: tilesAt(cam, z0, w, h) });
  if (fine > 0) layers.push({ z: z1, opacity: fine, tiles: tilesAt(cam, z1, w, h) });
  return layers;
};

export const satPath = (t: { z: number; x: number; y: number }) => `sat/${t.z}/${t.x}/${t.y}.jpg`;
