// Offline renderer: serves dist/, drives the page with headless Chromium,
// renders every frame deterministically and pipes JPEGs into ffmpeg together
// with the C++-synthesised soundtrack.
//
//   node scripts/render.mjs                     -> out/dead-sea-scrolls.mp4 (720x1280, 30 fps)
//   node scripts/render.mjs --w 1080            -> 1080x1920
//   node scripts/render.mjs --stills 1,8,20     -> out/still_<t>.png only
//   node scripts/render.mjs --from 20 --to 25   -> partial render
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

// playwright may be a local devDependency or a global install
const { chromium } = createRequire(import.meta.url)('playwright');

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]?.startsWith('--') ? true : all[i + 1] ?? true]] : acc), [])
);
const ROOT = resolve('dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff', '.bin': 'application/octet-stream' };

const server = createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = join(ROOT, p === '/' ? 'index.html' : p);
    if (!file.startsWith(ROOT)) throw new Error('bad path');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

const W = Number(args.w || 720);
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()));
page.on('pageerror', (e) => console.error('[page error]', e.message));
await page.goto(`http://localhost:${port}/index.html?capture&w=${W}${args.q ? '&' + args.q : ''}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
const { duration, fps } = await page.evaluate(() => ({ duration: window.__film.duration, fps: window.__film.fps }));
await mkdir('out', { recursive: true });

const grab = (t) => page.evaluate((t) => window.__film.render(t), t);
const decode = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');

if (args.stills) {
  for (const t of String(args.stills).split(',').map(Number)) {
    const url = await page.evaluate((t) => {
      window.__film.render(t);
      return document.getElementById('out').toDataURL('image/png');
    }, t);
    await writeFile(`out/still_${t.toFixed(2)}.png`, decode(url));
    console.log('still', t);
  }
} else {
  const from = Number(args.from || 0), to = Number(args.to || duration);
  const outFile = args.out || (from === 0 && to === duration ? 'out/dead-sea-scrolls.mp4' : `out/part_${from}_${to}.mp4`);
  const ff = spawn(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-ss', String(from), '-t', String(to - from), '-i', 'public/soundtrack.wav',
      '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', outFile],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );
  const n = Math.round((to - from) * fps);
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const buf = decode(await grab(from + i / fps));
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 30 === 0) {
      const el = (Date.now() - t0) / 1000;
      process.stdout.write(`\rframe ${i}/${n}  ${(i / Math.max(el, 0.001)).toFixed(1)} fps  eta ${(((n - i) * el) / Math.max(i, 1)).toFixed(0)}s   `);
    }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`\nwrote ${outFile}`);
}
await browser.close();
server.close();
