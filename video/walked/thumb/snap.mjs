// snap.mjs WORKDIR page.html out.jpg [scale] : thumbnail page -> image. WORKDIR holds land1.png, hero.png and the font.
import {createRequire} from 'module'; import path from 'path'; import fs from 'fs';
const load = (p) => createRequire(p)('playwright'); let pw; try { pw = load(import.meta.url); } catch { pw = load('/opt/node22/lib/node_modules/'); }
const [, , dir, page, out, k = '1'] = process.argv; const html = path.resolve(dir, path.basename(page)); fs.copyFileSync(page, html);
const b = await pw.chromium.launch(), p = await b.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: +k}); await p.goto('file://' + html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({path: out, type: 'jpeg', quality: 92}); await b.close();
