// Draws the words of single moments, without the pictures:   node checks/titles.mjs OUT_DIR SCALE t1,t2,...   (seconds)
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
const [out, scale, list] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: "src/index.ts" }), browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE, browser = await openBrowser("chrome", { browserExecutable }), composition = await selectComposition({ serveUrl, id: "Words", puppeteerInstance: browser });
const todo = list.split(",").map(Number); await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) { const t = todo.shift(), frame = Math.min(composition.durationInFrames - 1, Math.round(t * 30)); await renderStill({ composition, serveUrl, frame, scale: Number(scale), imageFormat: "png", output: `${out}/${String(frame).padStart(5, "0")}.png`, puppeteerInstance: browser }); } })); await browser.close({ silent: true });
