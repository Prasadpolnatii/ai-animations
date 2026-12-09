// Render stills of any composition at given frames: node tools/frames.mjs COMP_ID OUT_DIR f1 f2 ...  (SCALE env, default 0.5)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const [id, out, ...frames] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const SHELL = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browserExecutable = fs.existsSync(SHELL) ? SHELL : null;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), enableCaching: true, rspack: true });
const composition = await selectComposition({ serveUrl, id, browserExecutable });
for (const f of frames) {
  await renderStill({ serveUrl, composition, frame: Number(f), output: path.join(out, `f${String(f).padStart(6, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 88, scale: Number(process.env.SCALE ?? 0.5), browserExecutable });
  process.stdout.write(`${f} `);
}
console.log("done");
