// Projects Natural Earth land (1:10m) with the same orthographic projection the
// composition uses, and writes the clipped rings in 2x pixel space for the raster step.
import fs from "node:fs";
import { geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { createRequire } from "node:module";
import { makeProjection } from "./projection.mjs";

const require = createRequire(import.meta.url);
const cfg = JSON.parse(fs.readFileSync(new URL("../src/map-config.json", import.meta.url)));
const S = 2;
const topo = require("world-atlas/land-10m.json");
const land = feature(topo, topo.objects.land);
const proj = makeProjection(cfg, geoOrthographic).scale(cfg.scale * S)
  .translate(makeProjection(cfg, geoOrthographic).translate().map(v => v * S))
  .clipExtent([[-20, -20], [cfg.width * S + 20, cfg.height * S + 20]]);
const rings = []; let cur = null;
const ctx = {
  moveTo(x, y) { cur = [[x, y]]; rings.push(cur); },
  lineTo(x, y) { cur.push([x, y]); },
  closePath() {}, arc() {}, beginPath() {},
};
geoPath(proj, ctx)(land);
fs.writeFileSync(process.argv[2], JSON.stringify(rings.map(r => r.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]))));
console.log("rings", rings.length);
