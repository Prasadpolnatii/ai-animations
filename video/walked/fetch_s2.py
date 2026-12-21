"""Sentinel-2 cloudless 2016 (EOX, CC BY 4.0) mosaics resampled to the atlas's local km grid.
x = (lon-35.35)*94.18, y = (lat-32.25)*111.17.   Usage: fetch_s2.py OUTDIR"""
import sys, io, math, concurrent.futures as cf, subprocess, os
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
out = sys.argv[1]; os.makedirs(out + '/tiles', exist_ok=True)
AREAS = {  # name: zoom, west, east, south, north, output width
    'land': (12, 34.15, 36.35, 31.15, 33.75, 5000),
    'jeru': (14, 35.09, 35.41, 31.67, 31.89, 3800),
    'lake': (14, 35.40, 35.70, 32.66, 32.95, 3400),
}
def tx(lon, z): return (lon + 180) / 360 * 2**z
def ty(lat, z): r = np.radians(lat); return (1 - np.log(np.tan(r) + 1 / np.cos(r)) / math.pi) / 2 * 2**z
def get(a):
    z, x, y = a; f = f'{out}/tiles/{z}_{x}_{y}.jpg'
    for k in range(5):
        if os.path.exists(f) and os.path.getsize(f) > 80: return
        subprocess.run(['curl', '-s', '-f', '-m', '30', '-o', f, f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'])
    raise SystemExit('missing ' + f)
for name, (z, w, e, s, n, W) in AREAS.items():
    x0, x1 = int(tx(w, z)), int(tx(e, z)); y0, y1 = int(ty(n, z)), int(ty(s, z))
    jobs = [(z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    with cf.ThreadPoolExecutor(12) as ex: list(ex.map(get, jobs))
    m = Image.new('RGB', ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
    for _, x, y in jobs: m.paste(Image.open(f'{out}/tiles/{z}_{x}_{y}.jpg').convert('RGB'), ((x - x0) * 256, (y - y0) * 256))
    H = round(W * (n - s) * 111.17 / ((e - w) * 94.18)); a = np.asarray(m)
    lat = np.linspace(n, s, H); yy = (ty(lat, z) - y0) * 256; xx = np.linspace((tx(w, z) - x0) * 256, (tx(e, z) - x0) * 256, W)
    import cv2
    X, Y = np.meshgrid(xx.astype('f'), yy.astype('f'))
    r = np.zeros((H, W, 3), 'uint8')
    for k in range(0, H, 2000):  # cv2.remap limits map size, not source size, so go in strips
        ya = int(max(0, Y[k].min() - 4)); yb = int(min(a.shape[0], Y[min(H, k + 2000) - 1].max() + 5))
        r[k:k + 2000] = cv2.remap(a[ya:yb], X[k:k + 2000], Y[k:k + 2000] - ya, cv2.INTER_AREA if False else cv2.INTER_CUBIC)
    Image.fromarray(r).save(f'{out}/{name}_raw.png', compress_level=1); print(name, len(jobs), W, H, [(w-35.35)*94.18, (e-35.35)*94.18, (s-32.25)*111.17, (n-32.25)*111.17], flush=True)
