"""The real geography under the embroidery: from the Himalaya to Jerusalem, and Mount Everest itself.

    python map/build_map.py CACHE_DIR OUT_DIR [silk | peak | globe]

Sources
  Heights and sea depths: Terrain Tiles (SRTM, ETOPO1 and others), https://registry.opendata.aws/terrain-tiles/
  Coasts, rivers and lakes: Natural Earth 1:10m, public domain
  Colours to choose the threads by: NASA Blue Marble (ends-of-the-earth/public/map/earth-8k.jpg), public domain

silk.json + silk.bin   the map as the needle sees it, one sample every 2.5 km: height (km, sea negative), distance to the coast (100 km, land positive), colour
lines.bin              coasts, rivers and lake shores as lines (count; then per line: kind, points, x z x z ...), in units of 100 km
peak.json + peak.bin   Everest and its neighbours, 30 m apart, metres
globe.bin              the whole Earth, half a degree: land or water, colour (for the stitched globe)
"""
import concurrent.futures as cf, io, json, math, os, struct, subprocess, sys, zipfile
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

CACHE, OUT = sys.argv[1], sys.argv[2]; WANT = set(sys.argv[3:]) or {"silk", "peak", "globe"}
HERE = os.path.dirname(os.path.abspath(__file__)); EARTH = os.environ.get("EARTH", os.path.join(HERE, "../../ends-of-the-earth/public/map/earth-8k.jpg"))
DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"; NE = "https://naturalearth.s3.amazonaws.com/10m_physical/{}.zip"
LON0, LAT0, KX, KZ = 60.0, 22.0, 1.11195 * math.cos(math.radians(24)), 1.11195                 # one unit on the cloth is about 100 km
to_x = lambda lon: (np.asarray(lon, float) - LON0) * KX
to_z = lambda lat: -(np.asarray(lat, float) - LAT0) * KZ
mx = lambda lon: (np.asarray(lon, float) + 180) / 360
def my(lat):
    s = np.sin(np.radians(lat)); return 0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)


def fetch(z, tiles):
    os.makedirs(f"{CACHE}/dem", exist_ok=True); todo = [(DEM.format(z=z, x=x, y=y), f"{CACHE}/dem/{z}_{x}_{y}.png") for x, y in tiles]; todo = [q for q in todo if not (os.path.exists(q[1]) and os.path.getsize(q[1]) > 80)]
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "600", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(run, [todo[i::8] for i in range(8)]))
    missing = [f for _, f in todo if not os.path.exists(f)]
    if missing: raise SystemExit(f"{len(missing)} height tiles missing, e.g. {missing[:3]}")


def heights(z, lon, lat):
    n = 2 ** z; px, py = mx(lon) * n * 256, my(lat) * n * 256; x0, x1, y0, y1 = int(px.min() // 256), int(px.max() // 256), int(py.min() // 256), int(py.max() // 256); fetch(z, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)])
    def tile(x, y): a = np.asarray(Image.open(f"{CACHE}/dem/{z}_{x}_{y}.png").convert("RGB")).astype("f"); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    m = np.concatenate([np.concatenate([tile(x, y) for x in range(x0, x1 + 1)], 1) for y in range(y0, y1 + 1)], 0); return cv2.remap(m, (px - x0 * 256 - 0.5).astype("f"), (py - y0 * 256 - 0.5).astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def shapes(name):
    """Every line of a Natural Earth layer as lists of (lon, lat), with its attributes."""
    import shapefile
    f = f"{CACHE}/{name}.zip"
    if not (os.path.exists(f) and os.path.getsize(f) > 1000): subprocess.run(["curl", "-s", "-f", "-L", "--retry", "5", "-m", "600", "-o", f, NE.format(name)], check=True)
    z = zipfile.ZipFile(f); r = shapefile.Reader(shp=io.BytesIO(z.read(name + ".shp")), dbf=io.BytesIO(z.read(name + ".dbf")), shx=io.BytesIO(z.read(name + ".shx")), encoding="utf8", encodingErrors="replace")
    for q in r.iterShapeRecords():
        p = q.shape.points; cut = list(q.shape.parts) + [len(p)]
        for a, b in zip(cut, cut[1:]): yield np.array(p[a:b], float), q.record.as_dict()


def simple(p, eps):
    """Fewer points, the same line (Douglas and Peucker)."""
    keep = np.zeros(len(p), bool); keep[[0, -1]] = True; stack = [(0, len(p) - 1)]
    while stack:
        a, b = stack.pop()
        if b - a < 2: continue
        d = p[b] - p[a]; L = np.hypot(*d); q = p[a + 1 : b] - p[a]; e = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / L if L > 1e-9 else np.hypot(q[:, 0], q[:, 1]); i = int(e.argmax())
        if e[i] > eps: keep[a + 1 + i] = True; stack += [(a, a + 1 + i), (a + 1 + i, b)]
    return p[keep]


def silk():
    W, E, S, N, STEP = 18.0, 112.0, 0.5, 42.5, 0.025
    x0, x1, z0, z1 = float(to_x(W)), float(to_x(E)), float(to_z(N)), float(to_z(S)); w, h = int((x1 - x0) / STEP), int((z1 - z0) / STEP); X, Z = np.meshgrid(x0 + (np.arange(w) + 0.5) * STEP, z0 + (np.arange(h) + 0.5) * STEP); lon, lat = X / KX + LON0, LAT0 - Z / KZ
    raw = heights(7, lon, lat); land = np.zeros((h, w), np.uint8); px = lambda p: np.stack([(to_x(p[:, 0]) - x0) / STEP, (to_z(p[:, 1]) - z0) / STEP], 1)
    rings = [px(p) for p, _ in shapes("ne_10m_land")]; big = [r for r in rings if r[:, 0].max() > 0 and r[:, 0].min() < w and r[:, 1].max() > 0 and r[:, 1].min() < h]
    # fill all rings at once: islands in the sea, and the Caspian as a hole, come out right
    cv2.fillPoly(land, [np.round(r * 16).astype(np.int32) for r in big], 1, shift=4); lakes = np.zeros_like(land)
    for p, a in shapes("ne_10m_lakes"):
        q = px(p)
        if q[:, 0].max() > 0 and q[:, 0].min() < w and q[:, 1].max() > 0 and q[:, 1].min() < h and a.get("scalerank", 9) <= 4: cv2.fillPoly(lakes, [np.round(q * 16).astype(np.int32)], 1, shift=4)
    land = (land > 0) & (lakes == 0); d = (distance_transform_edt(land) - distance_transform_edt(~land)) * STEP
    H = np.where(land, np.maximum(raw, 1), np.minimum(raw, -1)) / 1000; H = np.where(land, gaussian_filter(np.where(land, H, 0), 1.0) / np.maximum(gaussian_filter(land.astype("f"), 1.0), 1e-3), H)
    im = np.asarray(Image.open(EARTH).convert("RGB")).astype("f"); u, v = (lon + 180) / 360 * im.shape[1] - 0.5, (90 - lat) / 180 * im.shape[0] - 0.5; col = np.stack([map_coordinates(gaussian_filter(im[..., k], 0.8), [v, u], order=1) for k in range(3)], -1)
    with open(f"{OUT}/silk.bin", "wb") as f: f.write(H.astype("<f4").tobytes()); f.write(d.astype("<f4").tobytes()); f.write(np.clip(col, 0, 255).astype(np.uint8).tobytes())
    json.dump({"w": w, "h": h, "x0": x0, "z0": z0, "step": STEP}, open(f"{OUT}/silk.json", "w")); print("silk", w, h, f"heights {H.min():.2f}..{H.max():.2f} km, land {100 * land.mean():.0f}%", flush=True)
    out = []
    def lines(kind, layer, eps, least, keep=lambda a: True):
        n = 0
        for p, a in shapes(layer):
            if not keep(a): continue
            q = np.stack([to_x(p[:, 0]), to_z(p[:, 1])], 1); ok = (q[:, 0] > x0) & (q[:, 0] < x1) & (q[:, 1] > z0) & (q[:, 1] < z1); i = 0
            while i < len(q):
                if not ok[i]: i += 1; continue
                j = i
                while j < len(q) and ok[j]: j += 1
                s = simple(q[i:j], eps) if j - i > 2 else q[i:j]
                if len(s) > 1 and np.hypot(*np.diff(s, axis=0).T).sum() > least: out.append((kind, s)); n += 1
                i = j
        print("  ", layer, n, "lines", flush=True)
    lines(0, "ne_10m_coastline", 0.035, 1.0)
    rivers = {"Ganges", "Ganga", "Yamuna", "Brahmaputra", "Yarlung", "Indus", "Nile", "Tigris", "Euphrates", "Jordan", "Godavari", "Krishna", "Narmada", "Ghaghara", "Kosi", "Sun Kosi", "Son", "Mahanadi", "Kaveri", "Cauvery", "Sutlej", "Chenab", "Blue Nile", "White Nile", "Atbara", "Shatt al Arab", "Padma", "Jamuna", "Meghna", "Hooghly", "Bhagirathi", "Damietta Branch", "Rosetta Branch", "El Bahr el Abyad", "El Bahr el Azraq", "Dihang", "Gandak", "Gomati", "Tapti", "Tapi", "Damodar", "Karnali", "Rosetta", "Damietta"}
    lines(1, "ne_10m_rivers_lake_centerlines", 0.03, 0.8, lambda a: any(k in rivers for k in (a.get("name"), a.get("name_en"), a.get("name_alt"))) or a.get("scalerank", 99) <= 5)
    lines(2, "ne_10m_lakes", 0.02, 0.8, lambda a: a.get("scalerank", 9) <= 4)
    with open(f"{OUT}/lines.bin", "wb") as f:
        f.write(struct.pack("<I", len(out)))
        for k, p in out: f.write(struct.pack("<II", k, len(p))); f.write(p.astype("<f4").tobytes())
    print("lines", len(out), "with", sum(len(p) for _, p in out), "points", flush=True)


def peak():
    """Everest (27.9881 N, 86.9250 E) in the middle; x east, z south, metres."""
    LAT, LON, SIZE, STEP = 27.955, 86.86, 46000, 30.0; n = int(SIZE / STEP); g = (np.arange(n) + 0.5) * STEP - SIZE / 2; X, Z = np.meshgrid(g, g); lat = LAT - Z / 110850.0; lon = LON + X / (111320.0 * math.cos(math.radians(LAT)))
    H = heights(12, lon, lat); ex, ez = (86.9250 - LON) * 111320 * math.cos(math.radians(LAT)), -(27.9881 - LAT) * 110850; i, j = int((ez + SIZE / 2) / STEP), int((ex + SIZE / 2) / STEP); near = H[i - 25 : i + 25, j - 25 : j + 25]
    H.astype("<f4").tofile(f"{OUT}/peak.bin"); json.dump({"n": n, "step": STEP, "lat": LAT, "lon": LON, "everest": [ex, float(near.max()), ez]}, open(f"{OUT}/peak.json", "w")); print("peak", n, f"{H.min():.0f}..{H.max():.0f} m, highest near the summit {near.max():.0f} m", flush=True)


def globe():
    w, h = 1440, 720; im = Image.open(EARTH).convert("RGB").resize((w, h), Image.LANCZOS); land = np.zeros((h * 4, w * 4), np.uint8)
    for p, _ in shapes("ne_10m_land"): cv2.fillPoly(land, [np.round(np.stack([(p[:, 0] + 180) / 360 * w * 4, (90 - p[:, 1]) / 180 * h * 4], 1) * 16).astype(np.int32)], 1, shift=4)
    a = cv2.resize(land.astype("f"), (w, h), interpolation=cv2.INTER_AREA); L = a > 0.5; km = distance_transform_edt(L) - distance_transform_edt(~L)
    with open(f"{OUT}/globe.bin", "wb") as f: f.write(struct.pack("<II", w, h)); f.write(km.astype("<f4").tobytes()); f.write(np.asarray(im).tobytes())
    print("globe", w, h, f"land {100 * L.mean():.0f}% of the picture", flush=True)


os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
for name in ("silk", "peak", "globe"):
    if name in WANT: globals()[name]()
