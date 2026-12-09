// Re-render only some frame ranges of a composition (one bundle, one browser), for patching a finished render.
// usage: node tools/render_ranges.mjs COMP_ID RUNS_JSON OUT_DIR    (RUNS_JSON: [[from, to], ...] inclusive)
// Each range is written as OUT_DIR/seg_<from>_<to>.mp4 (h264 crf 12, an intermediate for tools/splice_ranges.py).
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const [id, runsPath, out] = process.argv.slice(2);
const runs = JSON.parse(fs.readFileSync(runsPath, "utf8"));
fs.mkdirSync(out, { recursive: true });
const SHELL = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browserExecutable = fs.existsSync(SHELL) ? SHELL : null;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), enableCaching: true, rspack: true });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable });
const composition = await selectComposition({ serveUrl, id, browserExecutable, puppeteerInstance });
const t0 = Date.now();
let done = 0;
const total = runs.reduce((s, [a, b]) => s + b - a + 1, 0);
for (const [a, b] of runs) {
  const file = path.join(out, `seg_${a}_${b}.mp4`);
  if (fs.existsSync(file)) { done += b - a + 1; continue; }
  await renderMedia({ serveUrl, composition, codec: "h264", crf: 12, muted: true, frameRange: [a, b], outputLocation: file + ".tmp.mp4", concurrency: 4, puppeteerInstance, browserExecutable, imageFormat: "jpeg", jpegQuality: 92 });
  fs.renameSync(file + ".tmp.mp4", file);
  done += b - a + 1;
  const el = (Date.now() - t0) / 1000;
  console.log(`seg ${a}-${b} ok · ${done}/${total} frames · ${Math.round(el)} s elapsed · ~${Math.round((el / done) * (total - done) / 60)} min left`);
}
await puppeteerInstance.close({ silent: true });
console.log("ALL DONE");
