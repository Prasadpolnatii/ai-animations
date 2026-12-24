"""Satellite colour and heights for the film's map shots: the dive onto Petra, the road to Damascus, and the wider Levant.

    python map/build_map.py CACHE_DIR OUT_DIR [levant road petra near damascus]

Sources
  Sentinel-2 cloudless 2016, EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016)
  Terrain Tiles (SRTM and others), https://registry.opendata.aws/terrain-tiles/

For each area: NAME.json (its corners in web-mercator 0..1), NAME-col.jpg (colour), NAME-rel.jpg (R,G slope east/north,
B openness), NAME-wat.png (water), NAME.hgt (float32 metres, coarser). The King's Highway is drawn into road-way.png:
R glow round the road, G share of the way from Petra to Damascus, B the line itself.
"""
import concurrent.futures as cf, json, math, os, subprocess, sys
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

CACHE, OUT = sys.argv[1], sys.argv[2]
WANT = set(sys.argv[3:])
R = 6371008.8
URL = {"s2": "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg", "dem": "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"}
mx = lambda lon: (np.asarray(lon, float) + 180) / 360
def my(lat):
    s = np.sin(np.radians(lat)); return 0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)
lat_of = lambda y: np.degrees(2 * np.arctan(np.exp((0.5 - y) * 2 * math.pi)) - math.pi / 2)

PETRA, DAMASCUS = (30.3224, 35.4517), (33.5110, 36.3090)
def around(p, km):                                              # a square of that many kilometres
    d = km * 1000 / (2 * math.pi * R * math.cos(math.radians(p[0]))) / 2; x, y = float(mx(p[1])), float(my(p[0])); return (x - d, x + d, y - d, y + d)
def box(w, e, s, n): return (float(mx(w)), float(mx(e)), float(my(n)), float(my(s)))
#        corners                          colour zoom, height zoom, pixels across, height samples across
AREAS = {"levant": (box(32.0, 39.0, 28.3, 35.2), 10, 9, 4096, 1024), "road": (box(34.95, 36.75, 29.95, 33.85), 12, 11, 3400, 1200), "petra": (around(PETRA, 56), 13, 12, 4096, 1100), "near": (around(PETRA, 13), 14, 13, 2048, 900), "damascus": (around(DAMASCUS, 52), 13, 12, 3072, 700)}
# Petra, Shobak, Tafila, Kerak, Dibon, Madaba, Philadelphia (Amman), Gerasa, Edrei, and on to Damascus
WAY = [(30.3224, 35.4517), (30.36, 35.52), (30.532, 35.562), (30.70, 35.60), (30.84, 35.605), (31.02, 35.68), (31.181, 35.702), (31.36, 35.70), (31.500, 35.778), (31.717, 35.794), (31.85, 35.86), (31.955, 35.934), (32.12, 35.92), (32.281, 35.891), (32.47, 35.98), (32.623, 36.102), (32.86, 36.14), (33.10, 36.18), (33.32, 36.26), (33.511, 36.309)]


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
    out = [cv2.remap(m, (px[a:a + 2048] - x0 * 256 - 0.5).astype("f"), (py[a:a + 2048] - y0 * 256 - 0.5).astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for a in range(0, X.shape[0], 2048)]
    return np.concatenate(out, 0)


def area(name):
    (x0, x1, y0, y1), zc, zh, W, WH = AREAS[name]; H, HH = round(W * (y1 - y0) / (x1 - x0)), round(WH * (y1 - y0) / (x1 - x0))
    grid = lambda w, h: np.meshgrid(x0 + (np.arange(w) + 0.5) / w * (x1 - x0), y0 + (np.arange(h) + 0.5) / h * (y1 - y0))
    X, Y = grid(W, H); lat, lon = lat_of(Y), X * 360 - 180; cell = 2 * math.pi * R * math.cos(math.radians(float(lat.mean()))) * (x1 - x0) / W
    e = sample("dem", zh, X, Y); col = np.clip(sample("s2", zc, X, Y), 0, 255).astype(np.uint8)
    gy, gx = np.gradient(gaussian_filter(e, 0.8), cell); flat = gaussian_filter((np.hypot(gx, gy) < 0.004).astype("f"), 2) > 0.8
    w = (flat & (e < -385) & (lon > 35.3) & (lon < 35.65) & (lat > 31.0) & (lat < 31.85)) | (flat & (e < -200) & (e > -225) & (lon > 35.45) & (lon < 35.68) & (lat > 32.68) & (lat < 32.92)) | ((e <= 0.2) & (lon < 35.15) & (lat > 31)) | ((e <= 0.2) & (lon < 35.1) & (lat < 29.7))
    enc = lambda g: np.clip(127.5 + 127.5 * g / np.sqrt(1 + g * g), 0, 255); ao = sum((e - gaussian_filter(e, s)) / (s * cell) for s in (2, 6, 18, 50))
    Image.fromarray(col).save(f"{OUT}/{name}-col.jpg", quality=92); Image.fromarray(np.dstack([enc(-gx), enc(gy), np.clip(150 + 420 * ao, 0, 255)]).astype(np.uint8)).save(f"{OUT}/{name}-rel.jpg", quality=92, subsampling=0)
    Image.fromarray((gaussian_filter(w.astype("f"), 0.8) * 255).astype(np.uint8)).save(f"{OUT}/{name}-wat.png")
    X, Y = grid(WH, HH); h = sample("dem", zh, X, Y).astype("<f4"); h.tofile(f"{OUT}/{name}.hgt")
    if name == "road":
        way(x0, x1, y0, y1, W, H, cell)
    json.dump({"x0": x0, "x1": x1, "y0": y0, "y1": y1, "hw": WH, "hh": HH, "cell": cell}, open(f"{OUT}/{name}.json", "w")); print(name, f"{W}x{H}", f"{cell:.1f} m a pixel", f"heights {e.min():.0f}..{e.max():.0f}", flush=True)


def smooth_way(n=1200):
    p = np.array([(float(mx(o)), float(my(a))) for a, o in WAY]); q = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for t in np.linspace(0, 1, 60, endpoint=False): q.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    q.append(p[-1]); q = np.array(q); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; u = np.linspace(0, s[-1], n); q = np.stack([np.interp(u, s, q[:, k]) for k in (0, 1)], 1)
    wob = gaussian_filter(np.random.default_rng(5).normal(size=(n, 2)), (5, 0)) * 1.1e-4 * np.minimum(1, np.minimum(np.arange(n), n - 1 - np.arange(n)) / 40)[:, None]; return q + wob      # a road finds its way round things


def way(x0, x1, y0, y1, W, H, cell):
    q = smooth_way(); px = np.stack([(q[:, 0] - x0) / (x1 - x0) * W, (q[:, 1] - y0) / (y1 - y0) * H], 1); k = 2; w, h = W // k, H // k
    core = np.zeros((h, w), np.uint8); share = np.zeros((h, w), np.float32); near = np.full((h, w), 1e9, np.float32)
    for i in range(len(px) - 1): cv2.line(core, tuple(np.round(px[i] / k * 16).astype(int)), tuple(np.round(px[i + 1] / k * 16).astype(int)), 255, 1, cv2.LINE_AA, 4)
    dist, lab = cv2.distanceTransformWithLabels((core < 128).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); km = dist * cell * k / 1000
    ys, xs = np.where(core >= 128); from scipy.spatial import cKDTree
    idx = cKDTree(px / k).query(np.stack([xs, ys], 1))[1]; table = np.zeros(lab.max() + 1, np.float32); table[lab[ys, xs]] = idx / (len(px) - 1); share = table[lab]
    Image.fromarray(np.dstack([255 * np.exp(-(km / 1.6) ** 1.2), 255 * share, core]).astype(np.uint8)).save(f"{OUT}/road-way.png"); lat, lon = lat_of(q[:, 1]), q[:, 0] * 360 - 180; np.stack([lat, lon], 1).astype("<f8").tofile(f"{OUT}/way.f64")
    d = 2 * R * np.arcsin(np.sqrt(np.sin(np.radians(DAMASCUS[0] - PETRA[0]) / 2) ** 2 + math.cos(math.radians(PETRA[0])) * math.cos(math.radians(DAMASCUS[0])) * np.sin(np.radians(DAMASCUS[1] - PETRA[1]) / 2) ** 2)) / 1000
    la, lo = np.radians(lat), np.radians(lon); leg = 2 * R * np.arcsin(np.sqrt(np.sin(np.diff(la) / 2) ** 2 + np.cos(la[:-1]) * np.cos(la[1:]) * np.sin(np.diff(lo) / 2) ** 2)); print(f"Petra to Damascus: {d:.0f} km straight, {leg.sum() / 1000:.0f} km along the drawn road")


for k in ("s2", "dem"): os.makedirs(f"{CACHE}/{k}", exist_ok=True)
os.makedirs(OUT, exist_ok=True)
for n in AREAS:
    if not WANT or n in WANT: area(n)
