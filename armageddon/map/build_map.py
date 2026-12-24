"""Satellite colour and heights for every place in the film, from three continents down to one hill, and the roads to it.

    python map/build_map.py CACHE_DIR OUT_DIR [area ... | routes]

Sources
  Sentinel-2 cloudless 2016, EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016)
  Terrain Tiles (SRTM and others), https://registry.opendata.aws/terrain-tiles/

For each area: NAME.json (its corners in web-mercator 0..1), NAME-col.jpg (colour), NAME-rel.jpg (R,G slope east/north,
B openness), NAME-wat.png (water), NAME.hgt (float32 metres, coarser). Routes: way-NAME.f64 (latitude, longitude, evenly
spaced) and way-NAME.png on the "levant" area (R glow round the line, G share of the way along it). The routes follow the
known towns on each road; the bends between them are simplified.
"""
import concurrent.futures as cf, json, math, os, subprocess, sys
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_opening, gaussian_filter
from scipy.spatial import cKDTree

CACHE, OUT = sys.argv[1], sys.argv[2]
WANT = set(sys.argv[3:])
R = 6371008.8
URL = {"s2": "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg", "dem": "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"}
mx = lambda lon: (np.asarray(lon, float) + 180) / 360
def my(lat):
    s = np.sin(np.radians(lat)); return 0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)
lat_of = lambda y: np.degrees(2 * np.arctan(np.exp((0.5 - y) * 2 * math.pi)) - math.pi / 2)

MEGIDDO, VALLEY, BROW = (32.5848, 35.1838), (32.640, 35.270), (32.6810, 35.2986)      # the hill, the middle of the Jezreel Valley, the ridge above Nazareth
def around(p, km, dn=0.0, de=0.0):                              # a square of that many kilometres, its middle moved dn/de km
    lat, lon = p[0] + dn / 111.2, p[1] + de / 111.2 / math.cos(math.radians(p[0]))
    d = km * 1000 / (2 * math.pi * R * math.cos(math.radians(lat))) / 2; x, y = float(mx(lon)), float(my(lat)); return (x - d, x + d, y - d, y + d)
def box(w, e, s, n): return (float(mx(w)), float(mx(e)), float(my(n)), float(my(s)))
#        corners                        colour zoom, height zoom, pixels across, height samples across
AREAS = {
    "world": (box(18.0, 50.0, 22.5, 44.0), 8, 7, 4608, 1300), "levant": (box(30.8, 38.8, 29.2, 37.2), 10, 9, 4608, 1400), "land": (box(34.2, 36.4, 31.3, 33.6), 12, 11, 4608, 1500),
    "jezreel": (around(VALLEY, 56), 13, 12, 4608, 1700), "megiddo": (around(MEGIDDO, 9), 14, 13, 2048, 900), "brow": (around(BROW, 7), 14, 13, 1792, 900),
}


def fetch(jobs):
    todo = []
    for kind, z, x, y in jobs:
        f = f"{CACHE}/{kind}/{z}_{x}_{y}.{'jpg' if kind == 's2' else 'png'}"
        if not (os.path.exists(f) and os.path.getsize(f) > 80): todo.append((URL[kind].format(z=z, x=x, y=y), f))
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "600", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(run, [todo[i::8] for i in range(8)]))
    missing = [f for _, f in todo if not os.path.exists(f)]
    if missing: raise SystemExit(f"{len(missing)} tiles missing, e.g. {missing[:3]}")


def tile(kind, f):
    if kind == "s2": return np.asarray(Image.open(f + ".jpg").convert("RGB"))
    a = np.asarray(Image.open(f + ".png").convert("RGB")).astype(np.float32); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def sample(kind, z, X, Y):
    n = 2 ** z; px, py = X * n * 256, Y * n * 256; x0, x1, y0, y1 = int(px.min() // 256), int(px.max() // 256), int(py.min() // 256), int(py.max() // 256)
    fetch([(kind, z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)])
    m = np.concatenate([np.concatenate([tile(kind, f"{CACHE}/{kind}/{z}_{x}_{y}") for x in range(x0, x1 + 1)], 1) for y in range(y0, y1 + 1)], 0)
    if m.shape[0] >= 32767 or m.shape[1] >= 32767: raise SystemExit("too many tiles for one picture")
    out = [cv2.remap(m, (px[a:a + 2048] - x0 * 256 - 0.5).astype("f"), (py[a:a + 2048] - y0 * 256 - 0.5).astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for a in range(0, X.shape[0], 2048)]
    return np.concatenate(out, 0)


def water(e, col, lat, lon, cell):
    """Where there is water: the seas, the Dead Sea and the Sea of Galilee."""
    gy, gx = np.gradient(gaussian_filter(e, 0.8), cell); flat = gaussian_filter((np.hypot(gx, gy) < 0.006).astype("f"), 2) > 0.7
    r, g, b = (gaussian_filter(col[..., k].astype("f"), 1.2) for k in range(3)); blue = (b > r * 1.12) & (r < 95)                # sea, not fields or salt
    sea = (e <= 1.0) & blue & ~((lat < 30.8) & (lon < 32.2)) & ~((lat < 33.2) & (lon > 35.2) & (lon < 46))                      # not Egypt's hollows, not the Jordan valley
    dead = flat & (e < -385) & (lon > 35.3) & (lon < 35.65) & (lat > 31.0) & (lat < 31.85); lake = flat & (e < -200) & (e > -225) & (lon > 35.45) & (lon < 35.68) & (lat > 32.68) & (lat < 32.92)
    k = np.ones((3, 3), bool); return binary_opening(binary_closing(sea, k, 2), k, 2) | dead | lake


def area(name):
    (x0, x1, y0, y1), zc, zh, W, WH = AREAS[name]; H, HH = round(W * (y1 - y0) / (x1 - x0)), round(WH * (y1 - y0) / (x1 - x0))
    grid = lambda w, h: np.meshgrid(x0 + (np.arange(w) + 0.5) / w * (x1 - x0), y0 + (np.arange(h) + 0.5) / h * (y1 - y0))
    X, Y = grid(W, H); lat, lon = lat_of(Y), X * 360 - 180; cell = 2 * math.pi * R * math.cos(math.radians(float(lat.mean()))) * (x1 - x0) / W
    e = sample("dem", zh, X, Y); col = np.clip(sample("s2", zc, X, Y), 0, 255).astype(np.uint8); w = water(e, col, lat, lon, cell); e = np.where(w & (e > -200), 0, e)
    gy, gx = np.gradient(gaussian_filter(e, 0.8), cell); enc = lambda g: np.clip(127.5 + 127.5 * g / np.sqrt(1 + g * g), 0, 255); ao = sum((e - gaussian_filter(e, s)) / (s * cell) for s in (2, 6, 18, 50))
    Image.fromarray(col).save(f"{OUT}/{name}-col.jpg", quality=92); Image.fromarray(np.dstack([enc(-gx), enc(gy), np.clip(150 + 420 * ao, 0, 255)]).astype(np.uint8)).save(f"{OUT}/{name}-rel.jpg", quality=92, subsampling=0)
    Image.fromarray((gaussian_filter(w.astype("f"), 0.8) * 255).astype(np.uint8)).save(f"{OUT}/{name}-wat.png")
    k = max(1, round(W / WH)); small = cv2.resize(e.astype("f"), (WH, HH), interpolation=cv2.INTER_AREA if k > 1 else cv2.INTER_CUBIC); small.astype("<f4").tofile(f"{OUT}/{name}.hgt")
    json.dump({"x0": x0, "x1": x1, "y0": y0, "y1": y1, "hw": WH, "hh": HH, "cell": cell}, open(f"{OUT}/{name}.json", "w")); print(name, f"{W}x{H}", f"{cell:.1f} m a pixel", f"heights {e.min():.0f}..{e.max():.0f}, water {100 * w.mean():.1f}%", flush=True)


# ---- the routes ----
WAYS = {
    # the great road: Memphis, the edge of Sinai, Gaza, Aphek, through the pass to Megiddo, Hazor, Damascus, Hamath, Aleppo, Harran, Nineveh, Babylon
    "road": [(29.85, 31.25), (30.45, 31.70), (30.86, 32.20), (31.02, 32.95), (31.12, 33.80), (31.33, 34.24), (31.50, 34.45), (31.80, 34.70), (32.105, 34.93), (32.40, 35.02), (32.50, 35.10), MEGIDDO, (32.70, 35.36), (32.85, 35.50), (33.017, 35.568), (33.25, 35.80), (33.51, 36.30), (34.10, 36.70), (34.73, 36.72), (35.13, 36.75), (35.80, 36.90), (36.20, 37.16), (36.83, 38.00), (36.87, 39.03), (36.75, 41.0), (36.36, 43.15), (34.60, 43.70), (33.30, 44.20), (32.54, 44.42)],
    "pharaoh": [(29.85, 31.25), (30.45, 31.70), (30.86, 32.20), (31.02, 32.95), (31.12, 33.80), (31.33, 34.24), (31.50, 34.45), (31.80, 34.70), (32.105, 34.93), (32.40, 35.02), (32.50, 35.10), (32.575, 35.17), (32.60, 35.215)],
    # over the sea from Cyprus to Acre, and up into the valley
    "crusaders": [(34.55, 32.30), (34.10, 33.20), (33.50, 34.20), (33.05, 34.85), (32.93, 35.08), (32.80, 35.14), (32.70, 35.17), (32.625, 35.235)],
    "napoleon": [(32.93, 35.08), (32.86, 35.20), (32.77, 35.27), (32.70, 35.32), (32.66, 35.34), (32.625, 35.30), (32.612, 35.262)],
    # from Assyria and beyond, down past Damascus
    "north": [(36.36, 43.15), (36.80, 41.0), (36.87, 39.03), (36.40, 37.60), (35.60, 36.95), (34.73, 36.80), (33.95, 36.65), (33.45, 36.20), (33.02, 35.80), (32.75, 35.62), (32.60, 35.48), (32.605, 35.32), (32.60, 35.25)],
}


def smooth_way(points, n):
    p = np.array([(float(mx(o)), float(my(a))) for a, o in points]); q = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for t in np.linspace(0, 1, 60, endpoint=False): q.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    q.append(p[-1]); q = np.array(q); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; u = np.linspace(0, s[-1], n); q = np.stack([np.interp(u, s, q[:, k]) for k in (0, 1)], 1)
    wob = gaussian_filter(np.random.default_rng(5).normal(size=(n, 2)), (5, 0)) * min(7e-5, s[-1] * 0.004) * np.minimum(1, np.minimum(np.arange(n), n - 1 - np.arange(n)) / 40)[:, None]; return q + wob      # a road finds its way round things


def routes():
    (x0, x1, y0, y1), _, _, W, _ = AREAS["levant"]; H = round(W * (y1 - y0) / (x1 - x0)); k = 2; w, h = W // k, H // k; cell = 2 * math.pi * R * math.cos(math.radians(33.2)) * (x1 - x0) / w
    for name, points in WAYS.items():
        q = smooth_way(points, 1600); lat, lon = lat_of(q[:, 1]), q[:, 0] * 360 - 180; np.stack([lat, lon], 1).astype("<f8").tofile(f"{OUT}/way-{name}.f64")
        px = np.stack([(q[:, 0] - x0) / (x1 - x0) * w, (q[:, 1] - y0) / (y1 - y0) * h], 1); Y, X = np.mgrid[0:h, 0:w]; d, i = cKDTree(px).query(np.stack([X.ravel() + .5, Y.ravel() + .5], 1), distance_upper_bound=16000 / cell, workers=4)
        km = np.where(np.isinf(d), 99, d * cell / 1000).reshape(h, w); share = np.where(i >= len(px), 0, i / (len(px) - 1)).reshape(h, w)
        Image.fromarray(np.dstack([255 * np.exp(-(km / 2.6) ** 1.15), 255 * share, 0 * km]).astype(np.uint8)).save(f"{OUT}/way-{name}.png")
        la, lo = np.radians(lat), np.radians(lon); leg = 2 * R * np.arcsin(np.sqrt(np.sin(np.diff(la) / 2) ** 2 + np.cos(la[:-1]) * np.cos(la[1:]) * np.sin(np.diff(lo) / 2) ** 2)).sum() / 1000
        a, b = np.radians(points[0]), np.radians(points[-1]); straight = 2 * R * math.asin(math.sqrt(math.sin((b[0] - a[0]) / 2) ** 2 + math.cos(a[0]) * math.cos(b[0]) * math.sin((b[1] - a[1]) / 2) ** 2)) / 1000; print(f"{name}: {leg:.0f} km as drawn, {straight:.0f} km straight", flush=True)


if __name__ == "__main__":
    for k in ("s2", "dem"): os.makedirs(f"{CACHE}/{k}", exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    for n in AREAS:
        if not WANT or n in WANT: area(n)
    if not WANT or "routes" in WANT: routes()
