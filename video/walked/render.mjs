// render.mjs SITE OUTDIR [from] [to] [workers] : film frames -> 120-frame H.264 chunks. Finished chunks are kept, so a stopped render resumes.
import {createRequire} from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import {spawn} from 'child_process';
const load = (p) => createRequire(p)('playwright'); let pw; try { pw = load(import.meta.url); } catch { pw = load('/opt/node22/lib/node_modules/'); }
const {chromium} = pw, SOFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const ARGS = process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu'] : SOFT;   // GPU=1 uses the graphics card (much faster), default is the software renderer
const [, , root, out, a = '0', b = '1e9', nw = '3'] = process.argv, N = 120;
const mime = {'.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.js': 'text/javascript'};
const srv = http.createServer((q, r) => {
	const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])));
	if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
	r.writeHead(200, {'content-type': mime[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r)); fs.mkdirSync(out, {recursive: true});
const FPS = process.env.FPS || '24', total = +process.env.TOTAL || Math.max(...[...fs.readFileSync(root + '/timing.js', 'utf8').matchAll(/"e": ?(\d+)/g)].map((m) => +m[1])), end = Math.min(+b, total), jobs = [];
for (let c = Math.floor(+a / N) * N; c < end; c += N) if (!fs.existsSync(`${out}/${String(c).padStart(5, '0')}.mp4`)) jobs.push(c);
console.log('frames', total, 'chunks to do', jobs.length); let done = 0; const t0 = Date.now();
await Promise.all(Array.from({length: Math.min(+nw, jobs.length)}, async () => {
	const br = await chromium.launch({args: ARGS}), p = await br.newPage();
	p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)));
	await p.goto(`http://127.0.0.1:${srv.address().port}/renderer.html`); await p.waitForFunction(() => window.ready || window.failure, null, {timeout: 180000});
	const bad = await p.evaluate(() => window.failure); if (bad) throw new Error(bad);
	while (jobs.length) {
		const c = jobs.shift(), f = `${out}/${String(c).padStart(5, '0')}`, n = Math.min(N, total - c);
		const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '15', '-g', '48', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', `${f}.part.mp4`], {stdio: ['pipe', 'inherit', 'inherit']});
		const closed = new Promise((r) => ff.on('close', r));
		for (let k = c; k < c + n; k++) {
			const d = await p.evaluate((k) => renderAtlas(k).toDataURL('image/jpeg', 0.96), k);
			if (!ff.stdin.write(Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
		}
		ff.stdin.end(); if (await closed) throw new Error('ffmpeg failed at ' + c);
		fs.renameSync(`${f}.part.mp4`, `${f}.mp4`); done++; console.log(c, 'done', done, 'left', jobs.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
	}
	await br.close();
})); srv.close();
