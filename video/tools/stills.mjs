// Render review stills at given master-clock seconds: node tools/stills.mjs OUT_DIR sec1 sec2 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const [out, ...secs] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const SHELL = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browserExecutable = fs.existsSync(SHELL) ? SHELL : null;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), enableCaching: true, rspack: true });
const composition = await selectComposition({ serveUrl, id: "Documentary", browserExecutable });
for (const s of secs) {
  const frame = Math.round(Number(s) * 30);
  await renderStill({ serveUrl, composition, frame, output: path.join(out, `t${String(s).padStart(7, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 85, scale: Number(process.env.SCALE ?? 0.5), browserExecutable });
  process.stdout.write(`${s} `);
}
console.log("done");
