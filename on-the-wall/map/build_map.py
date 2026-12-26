"""The real geography on the wall of glazed bricks: from the Nile to Persia.

    python map/build_map.py CACHE_DIR OUT_DIR

Sources
  Heights: Terrain Tiles (SRTM, ETOPO1 and others), https://registry.opendata.aws/terrain-tiles/
  Coasts, rivers and lakes: Natural Earth 1:10m, public domain

wall.json + wall.bin   one sample a centimetre (1.5 km): height (km), distance to the coast (metres on the wall, land positive), distance to the nearest river (metres on the wall)
"""
import concurrent.futures as cf, io, json, math, os, struct, subprocess, sys, zipfile
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

CACHE, OUT = sys.argv[1], sys.argv[2]
DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"; NE = "https://naturalearth.s3.amazonaws.com/10m_physical/{}.zip"
LON0, LAT0, KM = 43.5, 30.0, 150.0                # the middle of the map; one metre on the wall is 150 km
KX, KY = 111.32 * math.cos(math.radians(LAT0)) / KM, 110.9 / KM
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


def wall():
    X0, X1, Y0, Y1, STEP = -9.4, 9.4, -6.4, 6.4, 0.01
    w, h = round((X1 - X0) / STEP) + 1, round((Y1 - Y0) / STEP) + 1; X, Y = np.meshgrid(X0 + np.arange(w) * STEP, Y0 + np.arange(h) * STEP); lon, lat = LON0 + X / KX, LAT0 + Y / KY
    raw = heights(7, lon, lat); px = lambda p: np.stack([((p[:, 0] - LON0) * KX - X0) / STEP, ((p[:, 1] - LAT0) * KY - Y0) / STEP], 1); near = lambda q: q[:, 0].max() > -50 and q[:, 0].min() < w + 50 and q[:, 1].max() > -50 and q[:, 1].min() < h + 50
    F = 2; land = np.zeros((h * F, w * F), np.uint8); lakes = np.zeros_like(land); fix = lambda q: np.round((q * F + (F - 1) / 2) * 16).astype(np.int32)
    cv2.fillPoly(land, [fix(q) for q in (px(p) for p, _ in shapes("ne_10m_land")) if near(q)], 1, shift=4)
    for p, a in shapes("ne_10m_lakes"):
        q = px(p)
        if near(q) and a.get("scalerank", 9) <= 6: cv2.fillPoly(lakes, [fix(q)], 1, shift=4)
    dry = (land > 0) & (lakes == 0); d = (distance_transform_edt(dry) - distance_transform_edt(~dry)) * STEP / F; d = cv2.resize(gaussian_filter(d.astype("f"), 1.6), (w, h), interpolation=cv2.INTER_AREA)
    line = np.ones((h * F, w * F), np.uint8); names = {"Nile", "Tigris", "Euphrates", "Jordan", "Shatt al Arab", "Karun", "Khabur", "Al Khabur", "Firat", "Dicle", "Furat", "Damietta Branch", "Rosetta Branch", "Damietta", "Rosetta", "Karkheh", "Diyala", "Great Zab", "Dez"}; n = 0
    for p, a in shapes("ne_10m_rivers_lake_centerlines"):
        q = px(p)
        if near(q) and any(k in names for k in (a.get("name"), a.get("name_en"), a.get("name_alt"))): cv2.polylines(line, [fix(q)], False, 0, 1, cv2.LINE_8, shift=4); n += 1
    r = cv2.resize(gaussian_filter((distance_transform_edt(line) * STEP / F).astype("f"), 1.2), (w, h), interpolation=cv2.INTER_AREA)
    H = gaussian_filter(np.maximum(raw, 0).astype("f"), 1.3) / 1000
    with open(f"{OUT}/wall.bin", "wb") as f: f.write(H.astype("<f4").tobytes()); f.write(d.astype("<f4").tobytes()); f.write(r.astype("<f4").tobytes())
    json.dump({"w": w, "h": h, "x0": X0, "y0": Y0, "step": STEP}, open(f"{OUT}/wall.json", "w")); print("wall", w, h, f"heights 0..{H.max():.2f} km, {n} rivers, land {100 * (d > 0).mean():.0f}%", flush=True)


os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True); wall()
