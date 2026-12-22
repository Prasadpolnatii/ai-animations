"""Assemble the renderer. Usage: build.py CODEX_DIR GEO_DIR VO_DIR|- OUTDIR
VO_DIR holds lines.json (per-line start/end) and optionally words.json; '-' uses estimated timing for look tests."""
import sys, json, re, shutil, subprocess, os
from pathlib import Path
codex, geo, vo, out = sys.argv[1:5]; here = Path(__file__).parent; out = Path(out); out.mkdir(parents=True, exist_ok=True); codex = Path(codex); geo = Path(geo)
FPS = 24; script = [l['text'] for l in json.load(open(here.parent / 'assets/walked/script.json'))['lines']]
tl = here / 'timeline.json'
if vo != '-' and tl.exists(): timing = json.loads(tl.read_text())
else:
    t = 0; sc = []
    for i, s in enumerate(script):
        d = 9.5 if i == 0 else 9 if i == 48 else max(5.2, len(s) / 15 + 1.0); w = re.sub(r'^[^.]*\. ', '', s, 1).split() if 0 < i < 48 else s.split()
        sc.append(dict(s=round(t * FPS), e=round((t + d) * FPS), words=[[x, round(1.2 + k * (d - 2) / len(w), 2)] for k, x in enumerate(w)])); t += d
    timing = dict(fps=FPS, scenes=sc)
f = json.load(open(codex / 'source/features.json')); info = dict(rows=f['rows'], rivers=f['rivers'])
water = json.load(open(codex / 'public/water.json')); shutil.copy(codex / 'public/region.json', here / 'region.json')
heights = (codex / 'source/heights.json')
(out / 'data.js').write_text('const grids=' + heights.read_text() + ',info=' + json.dumps(info) + ',MESH=' + (geo / 'mesh.json').read_text() + ',REGIONS=' + (geo / 'regions.json').read_text() + ',WATER=' + json.dumps(water) + ',GALILEE=' + (codex / 'source/galilee.json').read_text() + ';')
(out / 'timing.js').write_text('const TIMING=' + json.dumps(timing) + ';')
subprocess.run([shutil.which('esbuild', path=str(here.parent / 'node_modules/.bin')), str(here / 'satellite.js'), '--bundle', '--minify', '--global-name=Satellite', '--outfile=' + str(out / 'satellite.bundle.js'), '--log-level=warning'], check=True)
js = '\n'.join((here / n).read_text() for n in ('shaders.js', 'engine.js', 'city.js', 'scenes.js', 'film.js')); (out / 'film.js').write_text(js)
for n in ('land.jpg', 'jeru.jpg', 'lake.jpg', 'regions.png'): shutil.copy(geo / n, out / n)
for n in ('world-grade.jpg', 'region-grade.jpg', 'title.woff2', 'label.woff2'): shutil.copy(codex / 'public' / n, out / n)
(out / 'renderer.html').write_text('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000}</style><canvas id="out" width="1920" height="1080"></canvas>' + ''.join(f'<script src="{n}"></script>' for n in ('data.js', 'timing.js', 'satellite.bundle.js', 'film.js')))
print('frames', timing['scenes'][-1]['e'], 'sec', timing['scenes'][-1]['e'] / FPS)
