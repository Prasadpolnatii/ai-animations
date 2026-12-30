"""The land of the film: real heights and real colours round Mount Nebo, in metres east (x) and south (z) of the summit, true in direction and distance.

    python map/build_land.py CACHE_DIR assets/land [fetch cover colour height ...]

Sources
  colour   Sentinel-2 cloudless 2016, https://s2maps.eu by EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016)
  cover    ESA WorldCover 2021 v200, https://esa-worldcover.org, CC BY 4.0: where today's towns and fields are. They are taken out: Moses did not see them
  heights  Terrain Tiles (SRTM and others), https://registry.opendata.aws/terrain-tiles/
"""
import concurrent.futures as cf, math, os, pathlib, subprocess, sys
import cv2, numpy as np
from PIL import Image

CACHE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); WANT = set(sys.argv[3:]); OUT.mkdir(parents=True, exist_ok=True); CACHE.mkdir(parents=True, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None; cv2.setNumThreads(4)
NEBO = (31.76785, 35.72555); R = 6371000.0
URL = {"s2": "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg", "dem": "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"}
#         west      north    width   depth   metres a point: colour, heights; zoom: colour, heights
AREAS = {"wide":   (-145000, -215000, 250000, 350000, 50, 100, 12, 11),
         "near":   (-50000, -26000, 66000, 52000, 10, 30, 14, 12),
         "valley": (-42000, -112000, 50000, 87000, 20, 50, 13, 12),
         "tabor":  (-38000, -109000, 14000, 14000, 8, 20, 14, 13),
         "far":    (-560000, -640000, 1080000, 1080000, 600, 1200, 9, 8)}
want = lambda k: not WANT or k in WANT
if os.environ.get("ONLY"): AREAS = {k: v for k, v in AREAS.items() if k in os.environ["ONLY"].split(",")}


def where(x, z):
    """Metres east and south of the summit -> latitude, longitude."""
    d = np.hypot(x, z) / R; a = np.arctan2(x, -z); f0 = math.radians(NEBO[0]); la = np.arcsin(np.sin(f0) * np.cos(d) + np.cos(f0) * np.sin(d) * np.cos(a))
    lo = math.radians(NEBO[1]) + np.arctan2(np.sin(a) * np.sin(d) * np.cos(f0), np.cos(d) - np.sin(f0) * np.sin(la)); return np.degrees(la), np.degrees(lo)


def mercator(lat, lon, z): n = 2 ** z * 256; s = np.sin(np.radians(lat)); return (lon + 180) / 360 * n, (.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * n


def frame(x0, z0, w, d, z):
    e = np.linspace(0, 1, 60); xs = np.concatenate([x0 + e * w, x0 + e * w, 0 * e + x0, 0 * e + x0 + w]); zs = np.concatenate([0 * e + z0, 0 * e + z0 + d, z0 + e * d, z0 + e * d]); X, Y = mercator(*where(xs, zs), z); return int(X.min() // 256), int(X.max() // 256), int(Y.min() // 256), int(Y.max() // 256)


def fetch(kind, z, box):
    x0, x1, y0, y1 = box; ext = "jpg" if kind == "s2" else "png"; d = CACHE / kind; d.mkdir(exist_ok=True); miss = [(URL[kind].format(z=z, x=x, y=y), d / f"{z}_{x}_{y}.{ext}") for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]; miss = [(u, f) for u, f in miss if not (f.exists() and f.stat().st_size > 80)]
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "1200", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
    with cf.ThreadPoolExecutor(10) as ex: list(ex.map(run, [miss[i::10] for i in range(10)]))
    print(kind, z, (x1 - x0 + 1) * (y1 - y0 + 1), "tiles,", len(miss), "new", flush=True)


def mosaic(kind, z, box):
    x0, x1, y0, y1 = box; ext = "jpg" if kind == "s2" else "png"
    def one(x, y):
        f = CACHE / kind / f"{z}_{x}_{y}.{ext}"
        if not f.exists() or f.stat().st_size < 80: return np.zeros((256, 256, 3), np.uint8) if kind == "s2" else np.zeros((256, 256), np.float32)
        a = np.asarray(Image.open(f).convert("RGB"))
        if kind == "s2": return a
        a = a.astype(np.float32); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return np.concatenate([np.concatenate([one(x, y) for x in range(x0, x1 + 1)], 1) for y in range(y0, y1 + 1)], 0)


def lay(m, x0, z0, w, d, step, to, how=cv2.INTER_CUBIC):
    """Reads a picture at every point of a grid in metres. `to`: latitude, longitude -> picture point."""
    nx, nz = round(w / step), round(d / step); out = np.empty((nz, nx) + m.shape[2:], m.dtype); xs = x0 + (np.arange(nx) + .5) * step
    for a in range(0, nz, 512):
        zs = z0 + (np.arange(a, min(nz, a + 512)) + .5) * step; X, Z = np.meshgrid(xs, zs); px, py = to(*where(X, Z)); out[a:a + 512] = cv2.remap(m, px.astype("f"), py.astype("f"), how, borderMode=cv2.BORDER_REPLICATE)
    return out


def main():
    for name, (x0, z0, w, d, sc, sh, zc, zh) in AREAS.items():
        bc, bh = frame(x0, z0, w, d, zc), frame(x0, z0, w, d, zh)
        if want("fetch"): fetch("s2", zc, bc); fetch("dem", zh, bh)
        if want("colour"):
            m = mosaic("s2", zc, bc); a = lay(m, x0, z0, w, d, sc, lambda la, lo: tuple(p - o * 256 - .5 for p, o in zip(mercator(la, lo, zc), (bc[0], bc[2])))); np.save(CACHE / f"{name}-raw.npy", a); print(name, "colour", a.shape, flush=True)
        if want("height"):
            m = mosaic("dem", zh, bh); a = lay(m, x0, z0, w, d, sh, lambda la, lo: tuple(p - o * 256 - .5 for p, o in zip(mercator(la, lo, zh), (bh[0], bh[2])))); np.save(CACHE / f"{name}-dem.npy", a); print(name, "heights", a.shape, float(a.min()), float(a.max()), flush=True)
        if want("cover") and name != "far":
            import rasterio; from rasterio.windows import from_bounds; e = np.linspace(0, 1, 60); la, lo = where(np.concatenate([x0 + e * w, x0 + e * w, 0 * e + x0, 0 * e + x0 + w]), np.concatenate([0 * e + z0, 0 * e + z0 + d, z0 + e * d, z0 + e * d])); s, n, l, r = la.min() - .02, la.max() + .02, lo.min() - .02, lo.max() + .02; step = 1 / 12000 * max(1, 2 ** round(math.log2(sc / 9.3))); big = np.zeros((round((n - s) / step), round((r - l) / step)), np.uint8)
            for ty in range(int(s // 3) * 3, int(n) + 1, 3):
                for tx in range(int(l // 3) * 3, int(r) + 1, 3):
                    u = f"/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{ty:02d}E{tx:03d}_Map.tif"
                    with rasterio.open(u) as f:
                        a, b, c, g = max(l, tx), max(s, ty), min(r, tx + 3), min(n, ty + 3)
                        if a >= c or b >= g: continue
                        q = f.read(1, window=from_bounds(a, b, c, g, f.transform), out_shape=(round((g - b) / step), round((c - a) / step)), resampling=rasterio.enums.Resampling.nearest); i, j = round((n - g) / step), round((a - l) / step); q = q[:big.shape[0] - i, :big.shape[1] - j]; big[i:i + q.shape[0], j:j + q.shape[1]] = q
            a = lay(big, x0, z0, w, d, sc, lambda la, lo: ((lo - l) / step - .5, (n - la) / step - .5), cv2.INTER_NEAREST); np.save(CACHE / f"{name}-cover.npy", a); print(name, "cover", a.shape, dict(zip(*[v.tolist() for v in np.unique(a[::7, ::7], return_counts=True)])), flush=True)


if __name__ == "__main__": main()
