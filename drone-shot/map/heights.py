"""The real heights of the land, read around Mount Nebo.

    from heights import at            at(lat, lon) -> metres above the sea (arrays)
    from heights import where         where(x, z) -> lat, lon;  here(lat, lon) -> x, z      metres east and south of the summit, true in distance and direction from it

Terrain Tiles (SRTM and others), https://registry.opendata.aws/terrain-tiles/      CACHE: environment DEM_CACHE
"""
import concurrent.futures as cf, functools, math, os, pathlib, subprocess
import cv2, numpy as np
from PIL import Image

CACHE = pathlib.Path(os.environ.get("DEM_CACHE", "cache/tiles")); CACHE.mkdir(parents=True, exist_ok=True)
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"; R = 6371008.8
NEBO = (31.76785, 35.72555)                                             # Ras es-Siyagha, the spur over the valley where the old memorial church stands: "the top of Pisgah"


def fetch(z, xs, ys):
    todo = [(URL.format(z=z, x=x, y=y), CACHE / f"{z}_{x}_{y}.png") for x in xs for y in ys]; miss = [(u, f) for u, f in todo if not (f.exists() and f.stat().st_size > 80)]
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "900", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
    with cf.ThreadPoolExecutor(12) as ex: list(ex.map(run, [miss[i::12] for i in range(12)]))
    return len(miss)


@functools.lru_cache(4)
def mosaic(z, w, s, e, n):
    k = 2 ** z; X = lambda lon: (lon + 180) / 360 * k; Y = lambda lat: (0.5 - math.log((1 + math.sin(math.radians(lat))) / (1 - math.sin(math.radians(lat)))) / (4 * math.pi)) * k
    x0, x1, y0, y1 = int(X(w)), int(X(e)), int(Y(n)), int(Y(s)); new = fetch(z, range(x0, x1 + 1), range(y0, y1 + 1)); m = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            f = CACHE / f"{z}_{x}_{y}.png"
            if f.exists(): a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32); m[(y - y0) * 256 : (y - y0 + 1) * 256, (x - x0) * 256 : (x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    print("heights: zoom", z, m.shape, new, "new tiles", flush=True); return m, x0, y0, k


BOX = (33.85, 30.10, 37.10, 33.70)


def at(lat, lon, z=12, box=BOX):
    m, x0, y0, k = mosaic(z, *box); lat, lon = np.asarray(lat, float), np.asarray(lon, float); s = np.sin(np.radians(lat)); X = ((lon + 180) / 360 * k - x0) * 256 - .5; Y = ((0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * k - y0) * 256 - .5
    shape = np.broadcast(X, Y).shape; X, Y = np.broadcast_to(X, shape).astype("f").reshape(-1, 1), np.broadcast_to(Y, shape).astype("f").reshape(-1, 1); out = np.empty(len(X), np.float32)
    for a in range(0, len(X), 30000): out[a : a + 30000] = cv2.remap(m, X[a : a + 30000], Y[a : a + 30000], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0]
    return out.reshape(shape)


def where(x, z):
    d = np.hypot(x, z) / R; a = np.arctan2(x, -np.asarray(z, float)); p = math.radians(NEBO[0]); lat = np.arcsin(math.sin(p) * np.cos(d) + math.cos(p) * np.sin(d) * np.cos(a)); lon = math.radians(NEBO[1]) + np.arctan2(np.sin(a) * np.sin(d) * math.cos(p), np.cos(d) - math.sin(p) * np.sin(lat)); return np.degrees(lat), np.degrees(lon)


def here(lat, lon):
    p, q = math.radians(NEBO[0]), np.radians(np.asarray(lat, float)); l = np.radians(np.asarray(lon, float) - NEBO[1]); c = np.sin(p) * np.sin(q) + np.cos(p) * np.cos(q) * np.cos(l); d = np.arccos(np.clip(c, -1, 1)); a = np.arctan2(np.sin(l) * np.cos(q), np.cos(p) * np.sin(q) - np.sin(p) * np.cos(q) * np.cos(l)); return d * R * np.sin(a), -d * R * np.cos(a)
