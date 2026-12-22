// land.mjs SITE OUT.png [az el span ox oy light] : the film's glowing land with raised 3D lettering, no titles (thumbnail background)
import {createRequire} from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const load = (p) => createRequire(p)('playwright'); let pw; try { pw = load(import.meta.url); } catch { pw = load('/opt/node22/lib/node_modules/'); }
const [, , root, out, ...a] = process.argv, [az = -8, el = 24, span = 150, ox = 8, oy = 0] = a.slice(0, 5).map(Number), light = a[5] || 'golden', NAMES3 = a[6] || 'all';
const srv = http.createServer((q, r) => { const f = path.join(root, path.normalize(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': {'.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2'}[path.extname(f)]}); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r));
const b = await pw.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400)));
await p.goto(`http://127.0.0.1:${srv.address().port}/renderer.html`); await p.waitForFunction(() => window.ready || window.failure, null, {timeout: 120000});
const d = await p.evaluate(({az, el, span, ox, oy, light, NAMES3}) => {
	const L = {...LIGHT[light]}, pin = [0, 0], cam = rigA(pin, {T: [ox, oy], span, az, el, roll: 0}), o = {near: 0, span, p: pin, h: 0, T: [ox, oy], time: 3, v: .5, L, reveal: 900, regions: 1};
	current = uniforms({i: 1, region: 0, name: 'open', expo: 1.12}, cam, o); current.Active = 99; current.Shift = 0; current.LineK = 2.6; current.MapSat = 1.3; current.MapFog = .10; drawGL({region: 0}, 0, false, []);
	const D = document.createElement('canvas'); D.width = 1920; D.height = 1080; ctx = D.getContext('2d'); ctx.drawImage(canvas, 0, 0);
	const g = document.createElement('canvas'); g.width = 480; g.height = 270; const gx = g.getContext('2d'); gx.filter = 'blur(6px) brightness(1.1) contrast(1.6)'; gx.drawImage(canvas, 0, 0, 480, 270); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .28; ctx.drawImage(g, 0, 0, 1920, 1080); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
	const names = [['SAMARIA', 35.235, 32.30, 10.5, '#e2c8ff', '#43237a'], ['JUDEA', 35.03, 31.80, 14, '#ffe08a', '#7a4a06']];
	if (NAMES3 === 'left') names.splice(0, 9, ['JUDEA', 34.865, 31.79, 13, '#ffe08a', '#7a4a06']);   // room for a figure in the middle
	for (const [str, lon, lat, size, top, side] of names) { // real extrusion: the same letters stacked from the ground up
		const at = ll(lon, lat), F = 100; ctx.font = `600 ${F}px Atlas`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
		const ws = [...str].map((c) => ctx.measureText(c).width / F * size * 1.15 + size * .10), tot = ws.reduce((x, y) => x + y, 0), gz = broad(at, size), hgt = size * .20, N = 26;
		for (let k = 0; k <= N; k++) { let x = -tot / 2; const z = hgt * k / N + size * .02;
			[...str].forEach((ch, i) => { const m = x + ws[i] / 2; x += ws[i]; const q = [at[0] + m, at[1]], e = size * .5, O = proj(q, z, gz), A = proj([q[0] + e, q[1]], z, gz), B = proj([q[0], q[1] + e], z, gz); if (!O || !A || !B) return;
				ctx.save(); ctx.transform((A[0] - O[0]) / e * size / F, (A[1] - O[1]) / e * size / F, -(B[0] - O[0]) / e * size / F, -(B[1] - O[1]) / e * size / F, O[0], O[1]);
				if (k === 0) { ctx.shadowColor = '#000c'; ctx.shadowBlur = 34; ctx.shadowOffsetX = 16; ctx.shadowOffsetY = 12; }
				ctx.fillStyle = k === N ? top : side; ctx.fillText(ch, 0, 0); if (k === N) { ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 1.6; ctx.strokeText(ch, 0, 0); } ctx.restore(); }); } }
	return D.toDataURL('image/png');
}, {az, el, span, ox, oy, light, NAMES3});
fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await b.close(); srv.close();
