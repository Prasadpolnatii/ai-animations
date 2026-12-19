// Convert Natural Earth land polygons (world-atlas TopoJSON) into flat Float32
// ring buffers that the C++ rasteriser (map_raster in cpp/world.cpp) consumes:
//   [nRings, len_0 .. len_{n-1}, lon,lat, lon,lat, ...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
const atlas = (name) => JSON.parse(readFileSync(require.resolve(`world-atlas/${name}`), 'utf8'));

// Natural Earth "land" does not cut out lakes. The Dead Sea (northern basin
// and the southern pans, simplified) is added as an extra ring: the C++
// rasteriser fills even-odd, so a ring inside the land becomes water.
const DEAD_SEA = [
  [35.52, 31.77], [35.565, 31.73], [35.585, 31.62], [35.578, 31.5], [35.565, 31.38], [35.555, 31.3],
  [35.5, 31.265], [35.44, 31.2], [35.42, 31.1], [35.43, 31.03], [35.39, 31.05], [35.38, 31.15],
  [35.395, 31.3], [35.4, 31.42], [35.42, 31.53], [35.44, 31.63], [35.465, 31.71], [35.49, 31.76],
];

function rings(geo, bbox) {
  const out = [DEAD_SEA];
  const polys = [];
  for (const f of geo.features ?? [geo]) {
    const g = f.geometry;
    if (g.type === 'Polygon') polys.push(g.coordinates);
    else if (g.type === 'MultiPolygon') polys.push(...g.coordinates);
  }
  for (const poly of polys)
    for (const ring of poly) {
      if (bbox) {
        let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
        for (const [x, y] of ring) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
        if (maxX < bbox[0] || minX > bbox[2] || maxY < bbox[1] || minY > bbox[3]) continue;
      }
      out.push(ring);
    }
  const total = out.reduce((s, r) => s + r.length, 0);
  const buf = new Float32Array(1 + out.length + total * 2);
  buf[0] = out.length;
  out.forEach((r, i) => (buf[1 + i] = r.length));
  let k = 1 + out.length;
  for (const r of out) for (const [x, y] of r) { buf[k++] = x; buf[k++] = y; }
  return buf;
}

mkdirSync('public/geo', { recursive: true });
const world = atlas('land-50m.json');
const w = rings(feature(world, world.objects.land));
writeFileSync('public/geo/world50.bin', Buffer.from(w.buffer));
const hi = atlas('land-10m.json');
const a = rings(feature(hi, hi.objects.land), [34.0, 30.6, 36.6, 32.8]);
writeFileSync('public/geo/region10.bin', Buffer.from(a.buffer));
console.log(`world50: ${w[0]} rings, ${(w.byteLength / 1024) | 0} KB; region10: ${a[0]} rings, ${(a.byteLength / 1024) | 0} KB`);
