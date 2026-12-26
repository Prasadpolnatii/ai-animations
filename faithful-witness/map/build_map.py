"""Everything real in this film: the Moon, the lights of the world at night, and the land between Egypt and Canaan.

    python map/build_map.py CACHE_DIR OUT_DIR [moon | lights | near | rivers]

Sources
  NASA's Scientific Visualization Studio, CGI Moon Kit (LRO: LROC colour, LOLA heights), public domain
  NASA Earth Observatory / GIBS, Black Marble 2016 (Suomi NPP VIIRS), public domain
  Sentinel-2 cloudless 2016, EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016)
  Terrain Tiles (SRTM, ETOPO1 and others), https://registry.opendata.aws/terrain-tiles/

moon-col.jpg, moon.hgt (metres, float16, 16 samples a degree) | lights.jpg (the whole world, 28 samples a degree, squared to read) and
lights-near.jpg | near.json, near-col.jpg (colour), near-rel.jpg (R,G slope east/north, B openness), near-wat.png (water), near.hgt.
"""
import concurrent.futures as cf, glob, heapq, json, math, os, subprocess, sys, zipfile
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_opening, gaussian_filter, map_coordinates, minimum_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

CACHE, OUT = sys.argv[1], sys.argv[2]
WANT = set(sys.argv[3:])
R = 6371008.8
URL = {"s2": "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg", "dem": "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"}
RIVERS = "https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip"
mx = lambda lon: (np.asarray(lon, float) + 180) / 360
def my(lat):
    s = np.sin(np.radians(lat)); return 0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)
lat_of = lambda y: np.degrees(2 * np.arctan(np.exp((0.5 - y) * 2 * math.pi)) - math.pi / 2)

def around(p, km):                              # a square of that many kilometres
    d = km * 1000 / (2 * math.pi * R * math.cos(math.radians(p[0]))) / 2; x, y = float(mx(p[1])), float(my(p[0])); return (x - d, x + d, y - d, y + d)
def box(w, e, s, n): return (float(mx(w)), float(mx(e)), float(my(n)), float(my(s)))
#        corners                        colour zoom, height zoom, pixels across, height samples across
AREAS = {"near": (box(28.6, 37.4, 26.6, 34.0), 9, 8, 5120, 1700)}
NASA = "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/"
GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/VIIRS_Black_Marble/default/2016-01-01/500m/{z}/{y}/{x}.png"


def fetch(jobs):
    todo = []
    for kind, z, x, y in jobs:
        f = f"{CACHE}/{kind}/{z}_{x}_{y}.{'jpg' if kind == 's2' else 'png'}"
        if not (os.path.exists(f) and os.path.getsize(f) > 80): todo.append((URL[kind].format(z=z, x=x, y=y), f))
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "900", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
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


def grid(name, w):
    x0, x1, y0, y1 = AREAS[name][0]; h = round(w * (y1 - y0) / (x1 - x0)); X, Y = np.meshgrid(x0 + (np.arange(w) + 0.5) / w * (x1 - x0), y0 + (np.arange(h) + 0.5) / h * (y1 - y0)); lat = lat_of(Y)
    return X, Y, lat, X * 360 - 180, 2 * math.pi * R * math.cos(math.radians(float(lat.mean()))) * (x1 - x0) / w


def water(e, col, lat, lon, cell):
    """Where there is water: the seas, the great lakes of Turkey, Iraq and Iran, and the Dead Sea."""
    gy, gx = np.gradient(gaussian_filter(e, 0.8), cell); flat = gaussian_filter((np.hypot(gx, gy) < 0.006).astype("f"), 2) > 0.7
    r, g, b = (gaussian_filter(col[..., k].astype("f"), 1.2) for k in range(3)); blue = (b > r * 1.10) & (r < 105)
    hollow = ((lat < 31.2) & (lon > 24) & (lon < 32.2) & (lat > 28)) | ((lat < 33.2) & (lon > 35.2) & (lon < 36.2) & (lat > 29.8)) | ((lon > 40) & (lat > 30.6) & (lat < 36.5) & (lon < 47.7))      # Egypt's hollows, the Jordan valley, the plain of Iraq
    hollow &= ~((lat > 30.8) & (lon < 29.9))                                                             # west of the Nile's mouths the coast lies a little further south
    sea = (e <= 1.0) & (blue | (e < -4)) & ~hollow; dead = flat & (e < -385) & (lon > 35.3) & (lon < 35.65) & (lat > 31.0) & (lat < 31.85); lake = flat & (b > r * 1.25) & (r < 70) & (e > 1) & (lat > 32)
    k = np.ones((3, 3), bool); return binary_opening(binary_closing(sea, k, 2), k, 2) | dead | binary_opening(lake, k, 1)


def area(name):
    _, zc, zh, W, WH = AREAS[name]; x0, x1, y0, y1 = AREAS[name][0]; X, Y, lat, lon, cell = grid(name, W); H, HH = X.shape[0], round(WH * (y1 - y0) / (x1 - x0))
    raw = sample("dem", zh, X, Y); col = np.clip(sample("s2", zc, X, Y), 0, 255).astype(np.uint8); w = water(raw, col, lat, lon, cell); e = np.where(w & (raw > -200) & (raw < 8), 0, raw); e = np.where(w & (raw <= -200) & (lat < 28), 0, e)
    gy, gx = np.gradient(gaussian_filter(e, 0.8), cell); enc = lambda g: np.clip(127.5 + 127.5 * g / np.sqrt(1 + g * g), 0, 255); ao = sum((e - gaussian_filter(e, s)) / (s * cell) for s in (2, 6, 18, 50))
    Image.fromarray(col).save(f"{OUT}/{name}-col.jpg", quality=92); Image.fromarray(np.dstack([enc(-gx), enc(gy), np.clip(150 + 420 * ao, 0, 255)]).astype(np.uint8)).save(f"{OUT}/{name}-rel.jpg", quality=92, subsampling=0)
    Image.fromarray((gaussian_filter(w.astype("f"), 0.8) * 255).astype(np.uint8)).save(f"{OUT}/{name}-wat.png")
    small = lambda a: cv2.resize(a.astype("f"), (WH, HH), interpolation=cv2.INTER_AREA); small(e).astype("<f4").tofile(f"{OUT}/{name}.hgt")
    if name == "gulf":                                         # the floor: today's depths, a little smoothed, because they are only known to about a metre and a mile
        f = gaussian_filter(np.where(w, np.minimum(raw, -0.5), raw), 5); small(np.where(w, np.minimum(f, -0.3), np.maximum(e, 0.3))).astype("<f4").tofile(f"{OUT}/gulf.flo")
    json.dump({"x0": x0, "x1": x1, "y0": y0, "y1": y1, "hw": WH, "hh": HH, "cell": cell}, open(f"{OUT}/{name}.json", "w")); print(name, f"{W}x{H}", f"{cell:.1f} m a pixel", f"heights {raw.min():.0f}..{raw.max():.0f}, water {100 * w.mean():.1f}%", flush=True)


# ---- the Moon ----
def get(url, f):
    if not (os.path.exists(f) and os.path.getsize(f) > 1000): subprocess.run(["curl", "-s", "-f", "-L", "--retry", "5", "-m", "600", "-o", f, url], check=True)


def moon():
    get(NASA + "lroc_color_poles_8k.tif", f"{CACHE}/moon8k.tif"); get(NASA + "ldem_16_uint.tif", f"{CACHE}/ldem16.tif")
    cv2.imwrite(f"{OUT}/moon-col.jpg", cv2.imread(f"{CACHE}/moon8k.tif", cv2.IMREAD_COLOR), [1, 93]); h = cv2.imread(f"{CACHE}/ldem16.tif", cv2.IMREAD_UNCHANGED).astype("f") * 0.5 - 10000
    h.astype("<f2").tofile(f"{OUT}/moon.hgt"); print("moon", h.shape, f"{h.min():.0f}..{h.max():.0f} m", flush=True)


# ---- the lights of the world ----
def marble(z, w, e, s, n):
    """A piece of the night picture, as brightness of lamps only: moonlit ground and cloud-free sea are taken away."""
    d = 0.5625 / 2 ** z * 512; x0, x1, y0, y1 = int((w + 180) // d), int(math.ceil((e + 180) / d)) - 1, int((90 - n) // d), int(math.ceil((90 - s) / d)) - 1; os.makedirs(f"{CACHE}/gibs", exist_ok=True); jobs = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda q: get(GIBS.format(z=z, x=q[0], y=q[1]), f"{CACHE}/gibs/{z}_{q[0]}_{q[1]}.png"), jobs))
    m = np.concatenate([np.concatenate([cv2.imread(f"{CACHE}/gibs/{z}_{x}_{y}.png") for x in range(x0, x1 + 1)], 1) for y in range(y0, y1 + 1)], 0).astype("f"); px = d / 512
    a, b = round((w + 180 - x0 * d) / px), round((90 - n - y0 * d) / px); m = m[b:b + round((n - s) / px), a:a + round((e - w) / px)]; warm = np.minimum(m[..., 2], m[..., 1] * 1.12); v = np.clip((warm - 50) / 200, 0, 1); return v


def lights():
    v = marble(4, -180, 180, -90, 90); cv2.imwrite(f"{OUT}/lights.jpg", (np.sqrt(v) * 255).astype("u1"), [1, 93]); print("lights", v.shape, flush=True)
    v = marble(7, 28.6, 37.4, 26.6, 34.0); cv2.imwrite(f"{OUT}/lights-near.jpg", (np.sqrt(v) * 255).astype("u1"), [1, 94]); print("lights-near", v.shape, flush=True)


def rivers():
    """The Nile with its two arms, the Jordan and the lake it runs through, drawn into the water of the near map."""
    import shapefile
    f = f"{CACHE}/rivers.zip"; get(RIVERS, f); d = f"{CACHE}/rivers"; zipfile.ZipFile(f).extractall(d); j = json.load(open(f"{OUT}/near.json")); w = cv2.imread(f"{OUT}/near-wat.png", 0); H, W = w.shape
    r = shapefile.Reader(glob.glob(d + "/*.shp")[0]); names = [q[0] for q in r.fields[1:]].index("name"); n = 0
    for sh, rec in zip(r.iterShapes(), r.iterRecords()):
        if not any(k in str(rec[names]) for k in ("Nile", "Jordan", "Rosetta", "Damietta", "Damyat", "Rashid")): continue
        parts = list(sh.parts) + [len(sh.points)]; n += 1
        for a, b in zip(parts, parts[1:]):
            q = np.array(sh.points[a:b]); x = (mx(q[:, 0]) - j["x0"]) / (j["x1"] - j["x0"]) * W; y = (my(q[:, 1]) - j["y0"]) / (j["y1"] - j["y0"]) * H; cv2.polylines(w, [np.round(np.c_[x, y] * 16).astype("i4").reshape(-1, 1, 2)], False, 255, 9, cv2.LINE_AA, 4)
    gal = [(32.90, 35.60), (32.86, 35.63), (32.78, 35.64), (32.72, 35.60), (32.72, 35.57), (32.80, 35.54), (32.87, 35.55)]; q = np.array(gal); x = (mx(q[:, 1]) - j["x0"]) / (j["x1"] - j["x0"]) * W; y = (my(q[:, 0]) - j["y0"]) / (j["y1"] - j["y0"]) * H; cv2.fillPoly(w, [np.round(np.c_[x, y]).astype("i4")], 255, cv2.LINE_AA)
    cv2.imwrite(f"{OUT}/near-wat.png", cv2.GaussianBlur(w, (0, 0), 0.8)); print("rivers", n, "lines", flush=True)


for k in ("s2", "dem"): os.makedirs(f"{CACHE}/{k}", exist_ok=True)
os.makedirs(OUT, exist_ok=True)
if not WANT or "moon" in WANT: moon()
if not WANT or "lights" in WANT: lights()
for k in AREAS:
    if not WANT or k in WANT: area(k)
if not WANT or "rivers" in WANT or "near" in WANT: rivers()
