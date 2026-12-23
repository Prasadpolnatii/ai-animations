// Renders the film in small chunks with separate browsers. Run it again after a crash: finished frames are kept.
//   node scripts/render.mjs --name=preview --scale=0.4 --samples=6 --workers=3
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const name = arg("name", "preview");
const scale = arg("scale", "1");
const samples = Number(arg("samples", "10"));
const workers = Number(arg("workers", "3"));
const [first, last] = arg("frames", "0-599").split("-").map(Number);
const png = scale === "1";
const ext = png ? "png" : "jpeg";
const root = new URL("..", import.meta.url).pathname;
const dir = `${root}out/${name}`;
const file = (f) => `${dir}/${String(f).padStart(4, "0")}.${ext}`;
mkdirSync(dir, { recursive: true });

const run = (args) =>
  new Promise((done) => {
    const p = spawn("npx", ["remotion", ...args], { cwd: root, stdio: ["ignore", "pipe", "pipe"] });
    let log = "";
    p.stdout.on("data", (d) => (log += d));
    p.stderr.on("data", (d) => (log += d));
    p.on("close", (code) => done({ code, log }));
  });

const bundle = `${root}out/bundle-${name}`;
rmSync(bundle, { recursive: true, force: true });
const b = await run(["bundle", `--out-dir=${bundle}`]);
if (b.code) throw new Error(b.log);

const missing = () => Array.from({ length: last - first + 1 }, (_, i) => first + i).filter((f) => !existsSync(file(f)));
const started = Date.now();
const total = missing().length;
for (let round = 0; round < 3 && missing().length; round++) {
  const size = [30, 10, 3][round];
  const jobs = [];
  for (const f of missing()) {
    const j = jobs.at(-1);
    if (j && j[1] === f - 1 && f - j[0] < size) j[1] = f;
    else jobs.push([f, f]);
  }
  const worker = async (id) => {
    for (let job; (job = jobs.shift()); ) {
      const tmp = `${dir}/tmp-${id}`;
      rmSync(tmp, { recursive: true, force: true });
      const args = ["render", bundle, "CityScan", tmp, "--sequence", `--frames=${job[0]}-${job[1]}`, `--scale=${scale}`, `--props={"samples":${samples}}`];
      const { code, log } = await run([...args, "--concurrency=1", "--timeout=240000", `--image-format=${ext}`]);
      if (existsSync(tmp)) for (const f of readdirSync(tmp)) renameSync(`${tmp}/${f}`, file(Number(f.match(/(\d+)\./)[1])));
      rmSync(tmp, { recursive: true, force: true });
      if (code) console.log(`frames ${job.join("-")} will be tried again: ${log.trim().split("\n").at(-1)}`);
      const left = missing().length;
      const perFrame = (Date.now() - started) / 1000 / Math.max(1, total - left);
      console.log(`${total - left}/${total} frames, ${perFrame.toFixed(1)} s each, about ${Math.ceil((left * perFrame) / 60)} min left`);
    }
  };
  await Promise.all(Array.from({ length: workers }, (_, id) => worker(id)));
}
rmSync(bundle, { recursive: true, force: true });
if (missing().length) throw new Error(`Missing frames: ${missing().join(" ")}`);
const crf = png ? "15" : "20";
const video = `${root}out/${name}.mp4`;
const enc = spawnSync(
  "npx",
  ["remotion", "ffmpeg", "-y", "-framerate", "30", "-start_number", String(first), "-i", `${dir}/%04d.${ext}`, "-c:v", "libx264", "-preset", "slow", "-crf", crf, "-pix_fmt", "yuv420p", "-movflags", "+faststart", video],
  { cwd: root, encoding: "utf8" },
);
if (enc.status) throw new Error(enc.stderr.slice(-800));
console.log(`done: ${video}`);
