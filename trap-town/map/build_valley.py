"""The real valley round the crossroads of Agloe (NY 206 and Morton Hill Road, 41.96575 N, 74.90611 W), for the picture engine. The finished files are kept in Git (assets/valley): run this only to change them.

    python3 map/build_valley.py CACHE assets/valley        (numpy, scipy, opencv-python-headless, pillow, pyshp; internet)

x: metres east of the crossroads, z: metres south, heights in metres above it.
wide.bin, near.bin        heights, int16 in tenths of a metre: 1501 x 1501 every 12 m (9 km to every side), 1201 x 1201 every 2.5 m (1.5 km). Terrain Tiles (USGS 3DEP; public domain)
photo-9000.jpg, -1500     aerial photographs, USGS National Map (public domain); the number: metres from the middle to the edge
wood-9000.png, -1500      where trees stand (from the photographs)
print-9000.jpg, -1500     the road map (map/print.py), US Census TIGER/Line 2023 (public domain)
"""
import io, math, pathlib, subprocess, sys, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd
RAW, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); (RAW / "tiles").mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True); HERE = pathlib.Path(__file__).resolve().parent
LA0, LO0 = 41.96575, -74.90611; KX, KY = 111320 * math.cos(math.radians(LA0)), 111132
HIGH = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"; PHOTO = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}"


def fetch(url, f):
    if not f.exists():
        for k in range(5):
            try: f.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "map-builder"}), timeout=90).read()); break
            except Exception as e:
                if k == 4: raise SystemExit(f"cannot fetch {url}: {e}")
    return f


def grid(kind, z, half, n):
    """Tiles laid out on a square of n x n points, `half` metres to every side."""
    url = HIGH if kind == "h" else PHOTO; e = (np.arange(n) / (n - 1) * 2 - 1) * half; k = 2 ** z
    X = ((LO0 + e / KX) + 180) / 360 * k * 256 - .5; la = np.radians(LA0 - e / KY); Y = (1 - np.arcsinh(np.tan(la)) / np.pi) / 2 * k * 256 - .5
    x0, x1, y0, y1 = int(X.min() // 256), int((X.max() + 1) // 256), int(Y.min() // 256), int((Y.max() + 1) // 256); J = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    def one(q):
        a = np.asarray(Image.open(fetch(url.format(z=z, x=q[0], y=q[1]), RAW / "tiles" / f"{kind}-{z}-{q[0]}-{q[1]}")).convert("RGB").resize((256, 256))).astype(np.float32)
        return a if kind == "p" else (a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768)[..., None]
    with ThreadPoolExecutor(16) as p: T = dict(zip(J, p.map(one, J)))
    M = np.concatenate([np.concatenate([T[(x, y)] for x in range(x0, x1 + 1)], 1) for y in range(y0, y1 + 1)], 0)
    return cv2.remap(M, *np.meshgrid((X - x0 * 256).astype(np.float32), (Y - y0 * 256).astype(np.float32)), cv2.INTER_LINEAR)


def wood(p, m):
    """Trees are darker and rougher than meadows; water is darker still and smooth. m: metres a pixel."""
    g = p.astype(np.float32); l = g @ np.float32([.3, .59, .11]); s = lambda a, r: cv2.GaussianBlur(a, (0, 0), max(.6, r / m)); mean = s(l, 9); rough = np.sqrt(np.maximum(0, s(l * l, 9) - mean ** 2))
    k = np.clip((104 - mean) / 16, 0, 1) * np.clip((rough - 5) / 5, 0, 1); k = np.clip((s(k, 6) - .35) / .3, 0, 1); return (k * 255).astype(np.uint8)


if __name__ == "__main__":
    a = grid("h", 14, 9000, 1501); b = grid("h", 15, 1500, 1201); mid = b[600, 600]; np.save(RAW / "h9000.npy", cv2.resize(a, (3001, 3001), interpolation=cv2.INTER_CUBIC))
    for n, h in (("wide", a), ("near", b)): np.round((nd.gaussian_filter(h, .6) - mid) * 10).astype("<i2").tofile(OUT / f"{n}.bin")
    for z, half, n in ((14, 9000, 3000), (16, 1500, 2400)): p = np.clip(grid("p", z, half, n), 0, 255).astype(np.uint8); Image.fromarray(p).save(OUT / f"photo-{half}.jpg", quality=92); Image.fromarray(wood(p, 2 * half / n)).save(OUT / f"wood-{half}.png", optimize=True)
    for c in (36025, 36105):
        for k, u in (("roads", "ROADS"), ("linearwater", "LINEARWATER"), ("areawater", "AREAWATER")):
            d = RAW / f"tl_2023_{c}_{k}"
            if not d.exists(): zipfile.ZipFile(fetch(f"https://www2.census.gov/geo/tiger/TIGER2023/{u}/{d.name}.zip", RAW / f"{d.name}.zip")).extractall(d)
    subprocess.run([sys.executable, str(HERE / "print.py"), str(RAW), str(OUT), str(HERE.parent / "assets" / "fonts")], check=True); print("height of the crossroads above the sea:", round(float(mid), 1), "m")
