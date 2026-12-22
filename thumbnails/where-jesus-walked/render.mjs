// render.mjs WORKDIR land OUT.png "query"   |   render.mjs WORKDIR page.html OUT.jpg [scale]
import {createRequire} from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const load = (p) => createRequire(p)('playwright'); let pw; try { pw = load(import.meta.url); } catch { pw = load('/opt/node22/lib/node_modules/'); }
const [, , dir, what, out, arg = ''] = process.argv, here = import.meta.dirname, land = what === 'land', k = land ? 1 : +(arg || 1);
const type = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const srv = http.createServer((q, r) => { const n = path.normalize(q.url.split('?')[0]), f = [here, dir].map((d) => path.join(d, n)).find((f) => fs.existsSync(f)); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': type[path.extname(f)]}); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r));
const b = await pw.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), p = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: k});
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('response', (r) => r.status() > 399 && !r.url().includes('favicon') && console.log('missing', r.url()));
await p.goto(`http://127.0.0.1:${srv.address().port}/${land ? 'land.html?' + arg : what}`);
if (land) { await p.waitForFunction(() => window.done, null, {timeout: 90000}); fs.writeFileSync(out, Buffer.from((await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))).split(',')[1], 'base64')); }
else { await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.screenshot({path: out, ...(out.endsWith('.png') ? {} : {type: 'jpeg', quality: 92})}); }
await b.close(); srv.close();
