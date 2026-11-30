// Render several stills of one composition with a single bundle: node scripts/stills.mjs Paul 0.5 out/check 100 300 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [id, scale, dir, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
const envVariables = process.env.REMOTION_FORMAT ? { REMOTION_FORMAT: process.env.REMOTION_FORMAT } : {};
const composition = await selectComposition({ serveUrl, id, browserExecutable, envVariables });
for (const f of frames) {
  await renderStill({ serveUrl, composition, frame: Number(f), output: `${dir}/${id}-${f}.png`, scale: Number(scale), browserExecutable, envVariables });
  console.log("frame", f);
}
