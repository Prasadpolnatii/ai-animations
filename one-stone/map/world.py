"""The Earth's real relief for the stone: the whole globe, the lands round Judea, and the shore of the Dead Sea.

    python3 map/world.py CACHE_DIR      # -> assets/world/{earth,lands,shore}-h.png (16 bit: metres / 0.25 + 12000 * 4 ...) and .json

Heights and sea floor: Terrain Tiles (SRTM, GMTED, ETOPO1 and others), https://registry.opendata.aws/terrain-tiles/ . Lakes: Natural Earth 1:10m (public domain).
"""
import concurrent.futures as cf, io, json, math, pathlib, subprocess, sys, zipfile
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

CACHE = pathlib.Path(sys.argv[1]); CACHE.mkdir(parents=True, exist_ok=True); OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "world"; OUT.mkdir(parents=True, exist_ok=True)
DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"; NE = "https://naturalearth.s3.amazonaws.com/10m_physical/{}.zip"
my = lambda lat: 0.5 - np.log((1 + np.sin(np.radians(lat))) / (1 - np.sin(np.radians(lat)))) / (4 * math.pi)


def heights(z, lon, lat):
    lat = np.clip(lat, -85.0, 85.0); n = 2 ** z * 256; px, py = (lon + 180) / 360 * n, my(lat) * n; x0, x1, y0, y1 = int(px.min() // 256), min(2 ** z - 1, int(px.max() // 256)), max(0, int(py.min() // 256)), min(2 ** z - 1, int(py.max() // 256)); (CACHE / "dem").mkdir(exist_ok=True)
    todo = [(DEM.format(z=z, x=x, y=y), CACHE / "dem" / f"{z}_{x}_{y}.png") for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]; todo = [q for q in todo if not (q[1].exists() and q[1].stat().st_size > 80)]; print(z, len(todo), "tiles to fetch", flush=True)
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "600", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
    with cf.ThreadPoolExecutor(12) as ex: list(ex.map(run, [todo[i::12] for i in range(12)]))
    m = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), "f")
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): a = np.asarray(Image.open(CACHE / "dem" / f"{z}_{x}_{y}.png").convert("RGB")).astype("f"); m[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return cv2.remap(m, (px - x0 * 256 - .5).astype("f"), (py - y0 * 256 - .5).astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def shapes(name):
    import shapefile
    f = CACHE / f"{name}.zip"
    if not (f.exists() and f.stat().st_size > 1000): subprocess.run(["curl", "-s", "-f", "-L", "--retry", "5", "-m", "600", "-o", str(f), NE.format(name)], check=True)
    z = zipfile.ZipFile(f); r = shapefile.Reader(shp=io.BytesIO(z.read(name + ".shp")), dbf=io.BytesIO(z.read(name + ".dbf")), shx=io.BytesIO(z.read(name + ".shx")), encoding="utf8", encodingErrors="replace")
    for q in r.iterShapeRecords():
        p = q.shape.points; cut = list(q.shape.parts) + [len(p)]
        for a, b in zip(cut, cut[1:]): yield np.array(p[a:b], float), q.record.as_dict()


def layer(name, w, e, s, n, step, zoom, lakes=(), soft=0.6):
    W, H = round((e - w) / step), round((n - s) / step); lon, lat = np.meshgrid(w + (np.arange(W) + .5) * step, n - (np.arange(H) + .5) * step); h = np.zeros((H, W), "f")
    for a in range(0, H, 1024): h[a:a + 1024] = heights(zoom, lon[a:a + 1024], lat[a:a + 1024])
    land = np.zeros((H, W), np.uint8); fix = lambda p: np.round(np.stack([(p[:, 0] - w) / step, (n - p[:, 1]) / step], 1) * 16).astype(np.int32)
    for p, _ in shapes("ne_10m_land"): cv2.fillPoly(land, [fix(p)], 1, shift=4)
    coast = (edt(land) - edt(1 - land)).astype("f"); h = blur(h, soft)                                             # the map of the coast decides what is sea, not the coarse sea floor
    h = np.where(coast > 0, np.where((h < 2) & (h > -60), np.maximum(h, 2 + coast.clip(0, 6)), h), np.minimum(h, -4 + 6 * coast.clip(-40, 0)))
    lake = np.zeros_like(land)
    for p, a in shapes("ne_10m_lakes"):
        if (a.get("name") or "") in lakes: cv2.fillPoly(lake, [fix(p)], 1, shift=4); print("lake", a.get("name"))
    Image.fromarray(np.clip((h + 12000) * 2, 0, 65535).astype(np.uint16)).save(OUT / f"{name}-h.png", optimize=True)
    if lakes: Image.fromarray(np.clip(128 + (edt(lake) - edt(1 - lake)) * 6, 0, 255).astype(np.uint8)).save(OUT / f"{name}-lake.png", optimize=True)
    json.dump({"w": w, "e": e, "s": s, "n": n, "nx": W, "ny": H}, open(OUT / f"{name}.json", "w")); print(name, W, H, float(h.min()), float(h.max()), (OUT / f"{name}-h.png").stat().st_size // 1024, "KB", flush=True)


if __name__ == "__main__":
    layer("shore", 33.9, 36.9, 30.7, 33.1, .0010, 11, ("Dead Sea", "Sea of Galilee"))
    layer("lands", 22, 54, 21, 44, .0085, 8, ("Dead Sea", "Sea of Galilee", "Lake Tana"))
    layer("earth", -180, 180, -90, 90, 360 / 4096, 5)
