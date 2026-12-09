// Stills from a given bundle dir (or bundle now): node tools/frames_from.mjs SERVE_DIR|- COMP OUT f1 f2 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const [dir, id, out, ...frames] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const SHELL = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browserExecutable = fs.existsSync(SHELL) ? SHELL : null;
const serveUrl = dir === "-" ? await bundle({ entryPoint: path.resolve("src/index.ts"), enableCaching: true, rspack: true }) : dir;
const composition = await selectComposition({ serveUrl, id, browserExecutable });
for (const f of frames) await renderStill({ serveUrl, composition, frame: Number(f), output: path.join(out, `f${String(f).padStart(6, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 90, scale: 0.5, browserExecutable });
console.log("done");
