// Draws frames in headless Chromium and pipes the raw pixels to ffmpeg.
//   node scripts/render.mjs video [workers=2] [w=1920] [sub=6] [from=0] [to=end]   -> out/video.mp4
//   node scripts/render.mjs stills 0.5,1.2,3 [w=960] [sub=4]                        -> out/stills/*.png
import { spawn, execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { page } from './page.mjs'

const root = path.resolve(import.meta.dirname, '..'), { chromium } = createRequire(import.meta.url)('playwright'), [mode = 'video', a, b, c, d, e] = process.argv.slice(2)
const sinks = new Map()
const server = http.createServer(async (req, res) => {
  const p = req.url.split('?')[0]
  if (req.method === 'POST') { const parts = []; for await (const x of req) parts.push(x); await sinks.get(p)(Buffer.concat(parts)); return res.end('ok') }
  if (p === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(page)
  const f = p === '/main.js' ? `${root}/dist/main.js` : p.startsWith('/fonts/') ? `${root}/node_modules/@fontsource/${path.normalize(p.slice(7))}` : ''
  if (!f || !existsSync(f)) return res.writeHead(404).end(); res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'font/woff2' }).end(readFileSync(f))
}).listen(0); await new Promise((r) => server.once('listening', r)); const base = `http://127.0.0.1:${server.address().port}`

const open = async (w, sub) => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage()
  pg.on('console', (m) => { const s = m.text(); if (!/GPU stall|GL Driver Message/.test(s)) console.error('[page]', s) }); pg.on('pageerror', (x) => console.error('[error]', x.stack)); pg.setDefaultTimeout(180000)
  await pg.goto(`${base}/?w=${w}&sub=${sub}`); await pg.waitForFunction(() => window.ready, null, { timeout: 180000 }); return { br, pg, film: await pg.evaluate(() => window.film) }
}
const ff = (w, h, out, extra) => { const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', '60', '-i', '-', '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv', ...extra, out], { stdio: ['pipe', 'inherit', 'inherit'] }); return { write: (x) => new Promise((r) => (p.stdin.write(x) ? r() : p.stdin.once('drain', r))), end: () => new Promise((r) => { p.once('close', r); p.stdin.end() }) } }

if (mode === 'stills') {
  mkdirSync(`${root}/out/stills`, { recursive: true }); const { br, pg, film } = await open(+(b || 960), +(c || 4))
  for (const t of a.split(',')) { const s = Date.now(), out = `${root}/out/stills/${(+t).toFixed(2).padStart(5, '0')}.png`, k = ff(film.W, film.H, out, ['-frames:v', '1']); sinks.set('/s', k.write); await pg.evaluate(([f, u]) => window.push(f, u), [Math.round(+t * 60), `${base}/s`]); await k.end(); console.log(t, Date.now() - s, 'ms') }
  await br.close()
} else {
  mkdirSync(`${root}/out`, { recursive: true }); const n = +(a || 2), w = +(b || 1920), sub = +(c || 6), from = +(d || 0), t0 = Date.now(); let done = 0, next = from, last
  const CH = +(process.env.CHUNK || 30), parts = []
  await Promise.all(Array.from({ length: n }, async (_, i) => {
    const { br, pg, film } = await open(w, sub); last = Math.min(film.frames, +(e || film.frames))
    while (next < last) {
      const f0 = next, f1 = Math.min(last, f0 + CH); next = f1; const out = `${root}/out/part-${String(f0).padStart(5, '0')}.mkv`; parts.push(out)
      const k = ff(film.W, film.H, out, ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv420p', '-threads', '1']); sinks.set(`/${i}`, k.write)
      for (let f = f0; f < f1; f++) { await pg.evaluate(([f, u]) => window.push(f, u), [f, `${base}/${i}`]); done++; if (done % 60 === 0) console.log(`${done}/${last - from} frames, ${((Date.now() - t0) / 60000).toFixed(1)} min, ${(((Date.now() - t0) / done) * (last - from - done) / 60000).toFixed(1)} min left`) }
      await k.end()
    } await br.close()
  }))
  writeFileSync(`${root}/out/parts.txt`, parts.sort().map((p) => `file '${p}'`).join('\n'))
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${root}/out/parts.txt`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', `${root}/out/video.mp4`], { stdio: 'inherit' }); console.log('done', ((Date.now() - t0) / 60000).toFixed(1), 'min')
}
server.close()
