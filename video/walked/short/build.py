"""Vertical (1080x1920) page from the film's own engine.  Usage: build.py FILM_SITE OUT_SITE
The engine code is not forked: the wide-frame constants are swapped here, then short.js adds its own timeline and type."""
import sys, os
from pathlib import Path
src, out = map(Path, sys.argv[1:3]); here = Path(__file__).parent; w = here.parent; out.mkdir(parents=True, exist_ok=True)
js = '\n'.join((w / n).read_text() for n in ('shaders.js', 'engine.js', 'city.js', 'scenes.js', 'film.js'))
def sub(a, b, n=1):
    global js; c = js.count(a); assert c == n, (a, c); js = js.replace(a, b)
sub('canvas.width=1920;canvas.height=1080', 'canvas.width=1080;canvas.height=1920')
sub('const W=1920,H=1080,FOV=1.51,Asp=[1,16/9],Scr=[1,9/16];', 'const W=1080,H=1920,FOV=1.51,Asp=[1,1],Scr=[1,1];let PS=800;function zoomTo(s){PS=s;Asp[0]=s/540;Asp[1]=s/960;Scr[0]=540/s;Scr[1]=960/s}zoomTo(800);')
js = js.replace('W*.5+960*dot', 'W*.5+PS*dot').replace('(1-a.Shift)-960*dot', '(1-a.Shift)-PS*dot').replace('W/2+960*dot', 'W/2+PS*dot').replace('(1-current.Shift)-960*dot', '(1-current.Shift)-PS*dot')
js = js.replace('new OffscreenCanvas(320,180)', 'new OffscreenCanvas(180,320)').replace('0,0,320,180', '0,0,180,320')
js = js.replace('W/2,H/2,H*.55,W/2,H/2,H*1.12', 'W/2,H/2,H*.42,W/2,H/2,H*.80').replace('(1500-o[0])/250', '(W+40-o[0])/200')
js = js.replace('window.renderAtlas=renderAtlas;', '')
(out / 'film.js').write_text(js + '\n' + (here / 'cut.js').read_text() + '\n' + (here / 'short.js').read_text())
for n in ('data.js', 'timing.js', 'satellite.bundle.js', 'land.jpg', 'jeru.jpg', 'lake.jpg', 'regions.png', 'world-grade.jpg', 'region-grade.jpg', 'title.woff2', 'label.woff2'):
    if not (out / n).exists(): os.symlink((src / n).resolve(), out / n)
(out / 'heavy.woff2').write_bytes((w / 'thumb/barlow-condensed-latin-900-normal.woff2').read_bytes())
(out / 'renderer.html').write_text((src / 'renderer.html').read_text().replace('width="1920" height="1080"', 'width="1080" height="1920"'))
print('built', out)
