// Samples the whole camera path and reports every moment inside a building or below the ground.
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("..", import.meta.url).pathname;
const out = await build({ entryPoints: [`${root}src/film/camera.ts`], bundle: true, format: "esm", write: false, platform: "node" });
const { cameraAt } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
const boxes = JSON.parse(readFileSync(`${root}data/collision.json`, "utf8")).map((c) => {
  const xs = c.r.filter((_, i) => i % 2 === 0), zs = c.r.filter((_, i) => i % 2);
  return { ...c, b: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] };
});
const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};
const M = 1.2; // stay this far from walls
const bad = [];
let top = 0, at = 0;
for (let f = 0; f <= 600; f += 0.25) {
  const { position: p, speed } = cameraAt(f / 30);
  if (speed > top) (top = speed), (at = f);
  if (p.y < 1.5) bad.push([f, "below ground", p.y.toFixed(1)]);
  for (const c of boxes) {
    if (p.y < c.y0 - M || p.y > c.y1 + M || p.x < c.b[0] - M || p.x > c.b[1] + M || p.z < c.b[2] - M || p.z > c.b[3] + M) continue;
    if ([[0, 0], [M, 0], [-M, 0], [0, M], [0, -M]].some(([a, b]) => inside(c.r, p.x + a, p.z + b))) bad.push([f, "inside building", c.y1]);
  }
}
console.log(`checked 2401 moments, top speed ${Math.round(top * 3.6)} km/h at frame ${at}`);
if (bad.length) {
  const frames = [...new Set(bad.map((b) => Math.floor(b[0])))];
  console.log(`${frames.length} bad frames: ${frames.join(" ")}`);
  console.log(bad.slice(0, 6));
  process.exit(1);
}
console.log("path is clear");
