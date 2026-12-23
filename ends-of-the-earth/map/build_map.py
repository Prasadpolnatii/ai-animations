"""Everything the camera needs beyond the channel's own Blue Marble globe (public/map/earth-*.jpg).

Two places get real close-up detail, Jerusalem ("j") and Rapa ("r"): six nested squares each, every one three
times wider than the last, so the camera can fall from space to the ground without a visible seam.

    python map/build_map.py CACHE_DIR [j|r|globe|regions|mesh ...]

Sources
  Sentinel-2 cloudless 2016, EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016)
  Terrain Tiles (SRTM, GMTED2010, ETOPO1), https://registry.opendata.aws/terrain-tiles/
  Copernicus GLO-30 height model for Rapa, (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018,
  provided under COPERNICUS by the European Union and ESA, https://registry.opendata.aws/copernicus-dem/
  Natural Earth coastline (npm world-atlas), public domain
  Rapa: one clear Copernicus Sentinel-2 pass, 19 December 2021 (the mosaic above has no picture of the island),
  https://registry.opendata.aws/sentinel-2-l2a-cogs/
  Clouds: Natural Earth III / shadedrelief.com by way of webgl-earth

Written to public/map
  {site}{level}-col.jpg   satellite colour, untouched (the film's palette is applied in the shader)
  {site}{level}-rel.jpg   R,G = slope to the east and north, B = how open the ground is to the sky
  {site}{level}-wat.png   0 = land, 16..255 = water, brighter is deeper
  {site}-mesh.bin         heights (int16, metres) on the log-polar grid described in src/stage/grid.json
  globe-rel.jpg, globe-wat.png   the same for the whole planet
"""
import concurrent.futures as cf, json, math, os, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "map")
CACHE = sys.argv[1]
WANT = set(sys.argv[2:]) or {"j", "r", "globe", "regions", "mesh"}
R = 6371.0088
SITES = {"j": (31.7780, 35.2354), "r": (-27.6050, -144.3350)}
SPANS = [16, 48, 144, 432, 1296, 3888]          # km across, true at the site
SATZ = [14, 13, 11, 10, 8, 7]
DEMZ = [13, 12, 11, 9, 8, 6]
SIZE = 2048
URL = {
    "s2": "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg",
    "dem": "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
}
mx = lambda lon: (np.asarray(lon, float) + 180) / 360
def my(lat):
    s = np.sin(np.radians(np.clip(lat, -85.05, 85.05)))
    return 0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)


def fetch(jobs):
    """Download map tiles, eight connections at a time, skipping what is already in the cache."""
    todo = []
    for kind, z, x, y in jobs:
        f = f"{CACHE}/{kind}/{z}_{x}_{y}.{'jpg' if kind == 's2' else 'png'}"
        if not (os.path.exists(f) and os.path.getsize(f) > 80):
            todo.append((URL[kind].format(z=z, x=x, y=y), f))
    chunks = [todo[i::8] for i in range(8)]
    def run(ch):
        if not ch: return
        cfg = "".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch)
        subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "600", "-K", "-"], input=cfg.encode())
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(run, chunks))
    missing = [f for _, f in todo if not os.path.exists(f)]
    if missing: raise SystemExit(f"{len(missing)} tiles missing, e.g. {missing[:3]}")


def mosaic(kind, z, x0, x1, y0, y1):
    n = 2 ** z
    jobs = [(kind, z, x % n, min(max(y, 0), n - 1)) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    fetch(sorted(set(jobs)))
    rows = []
    for y in range(y0, y1 + 1):
        row = [tile(kind, f"{CACHE}/{kind}/{z}_{x % n}_{min(max(y, 0), n - 1)}") for x in range(x0, x1 + 1)]
        rows.append(np.concatenate(row, 1))
    return np.concatenate(rows, 0)


def tile(kind, f):
    if kind == "s2": return np.asarray(Image.open(f + ".jpg").convert("RGB"))
    a = np.asarray(Image.open(f + ".png").convert("RGB")).astype(np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def sample(kind, z, X, Y):
    """Sample a tile layer at mercator coordinates X, Y in 0..1 (X may run past the date line)."""
    n = 2 ** z; px, py = X * n * 256, Y * n * 256
    x0, x1 = int(px.min() // 256) , int(px.max() // 256); y0, y1 = int(py.min() // 256), int(py.max() // 256)
    m = mosaic(kind, z, x0, x1, y0, y1)
    U, V = (px - x0 * 256 - 0.5).astype("f"), (py - y0 * 256 - 0.5).astype("f")
    if m.shape[0] < 32000 and m.shape[1] < 32000: return cv2.remap(m, U, V, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    raise SystemExit("mosaic too large")


def depth_code(e):   # sea depth in metres (negative) to 16..255: fine steps near the shore, coarse in the deep
    return np.clip(16 + 239 * np.sqrt(np.clip(-e, 0, 6500) / 6500), 16, 255)


def relief(e, cell):
    """Slopes and sky openness. e: metres, cell: metres per pixel."""
    gy, gx = np.gradient(e, cell)
    enc = lambda g: np.clip(127.5 + 127.5 * g / np.sqrt(1 + g * g), 0, 255)
    ao = np.zeros_like(e)
    for s in (2, 6, 18, 50):
        ao += (e - gaussian_filter(e, s)) / (s * cell)
    return np.dstack([enc(-gx), enc(gy), np.clip(150 + 420 * ao, 0, 255)]).astype(np.uint8)


PASS = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/6/J/YQ/2021/12/S2B_6JYQ_20211219_0_L2A/"
_rapa = None
def rapa_photo(lon, lat):
    """Colour and land mask of Rapa from the 2021 pass, sampled at lon, lat. Land = green plants, or high ground."""
    global _rapa
    if _rapa is None:
        import rasterio
        from rasterio.warp import transform as tf
        from rasterio.windows import from_bounds
        os.environ["GDAL_DISABLE_READDIR_ON_OPEN"] = "EMPTY_DIR"
        def band(name):
            with rasterio.open("/vsicurl/" + PASS + name + ".tif") as d:
                (x,), (y,) = tf("EPSG:4326", d.crs, [SITES["r"][1]], [SITES["r"][0]]); h = 7000
                return d.read(window=from_bounds(x - h, y - h, x + h, y + h, d.transform)), d.crs, x - h, y + h
        with cf.ThreadPoolExecutor(3) as ex: tci, red, nir = ex.map(band, ("TCI", "B04", "B08"))
        rgb = tci[0].transpose(1, 2, 0); r, n = red[0][0].astype("f"), nir[0][0].astype("f")
        land = gaussian_filter(((n - r) / (n + r + 1) > 0.22).astype("f"), 1.0) > 0.5
        k = np.ones((3, 3), np.uint8); land = cv2.morphologyEx(land.astype(np.uint8), cv2.MORPH_CLOSE, k, iterations=2)
        cnt, lab, st, _ = cv2.connectedComponentsWithStats(land); keep = [i for i in range(1, cnt) if st[i, 4] > 150]
        land = np.isin(lab, keep).astype(np.uint8)
        cnt, lab, st, _ = cv2.connectedComponentsWithStats(1 - land)          # small holes in the land are roofs and rock, not lakes
        for i in range(1, cnt):
            if st[i, 4] < 4000: land[lab == i] = 1
        _rapa = (rgb, land.astype("f"), tci[1], tci[2], tci[3])
    from rasterio.warp import transform as tf
    rgb, land, crs, x0, y0 = _rapa; sh = lon.shape
    x, y = tf("EPSG:4326", crs, lon.ravel().tolist(), lat.ravel().tolist())
    U = ((np.array(x).reshape(sh) - x0) / 10 - 0.5).astype("f"); V = ((y0 - np.array(y).reshape(sh)) / 10 - 0.5).astype("f")
    c = cv2.remap(rgb, U, V, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return c, cv2.remap(land, U, V, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


GLO30 = "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S28_00_W145_00_DEM/Copernicus_DSM_COG_10_S28_00_W145_00_DEM.tif"
_hills = None
def rapa_heights(lon, lat):
    """Heights from the Copernicus GLO-30 model (30 m), lightly smoothed. Zero away from the island."""
    global _hills
    if _hills is None:
        import rasterio
        from rasterio.windows import from_bounds
        os.environ["GDAL_DISABLE_READDIR_ON_OPEN"] = "EMPTY_DIR"
        with rasterio.open("/vsicurl/" + GLO30) as d:
            b = (-144.45, -27.70, -144.22, -27.50); _hills = gaussian_filter(d.read(1, window=from_bounds(*b, d.transform)).astype("f"), 0.7), d.res, b
    h, res, b = _hills
    return cv2.remap(h, ((lon - b[0]) / res[0] - 0.5).astype("f"), ((b[3] - lat) / res[1] - 0.5).astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def lonlat(X, Y):
    lon = (X * 360 - 180 + 180) % 360 - 180
    return lon, np.degrees(2 * np.arctan(np.exp((0.5 - Y) * 2 * math.pi)) - math.pi / 2)


def coast(lon, lat):
    """Natural Earth land mask sampled at lon, lat (0..1)."""
    m = land_raster(); h, w = m.shape
    U = ((lon + 180) / 360 * w - 0.5).astype("f"); V = ((90 - lat) / 180 * h - 0.5).astype("f")
    return cv2.remap(m, U, V, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


_land = None
def land_raster(w=8192):
    global _land
    if _land is None:
        topo = json.load(open(os.path.join(HERE, "..", "node_modules", "world-atlas", "land-10m.json")))
        sx, sy = topo["transform"]["scale"]; tx, ty = topo["transform"]["translate"]
        arcs = []
        for a in topo["arcs"]:
            p = np.cumsum(np.array(a), 0); arcs.append(p * [sx, sy] + [tx, ty])
        ring = lambda ids: np.concatenate([(arcs[i] if i >= 0 else arcs[~i][::-1]) for i in ids])
        h = w // 2; img = np.zeros((h, w), np.uint8)
        geoms = topo["objects"]["land"]["geometries"]
        for g in geoms:
            polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
            for poly in polys:
                for turn in (0, 360, -360):                  # land that crosses the date line is unrolled and drawn on both sides
                    rings = []
                    for r in poly:
                        q = ring(r).copy(); q[:, 0] = np.unwrap(q[:, 0], period=360) + turn
                        rings.append(np.round((q + [180, 0]) * [1, -1] * [w / 360, h / 180] + [0, h / 2]).astype(np.int32))
                    if rings[0][:, 0].max() < 0 or rings[0][:, 0].min() > w: continue
                    cv2.fillPoly(img, rings[:1], 255)
                    if len(rings) > 1: cv2.fillPoly(img, rings[1:], 0)
        _land = cv2.GaussianBlur(img, (0, 0), 0.6).astype(np.float32) / 255
    return _land


def water(site, e, lon, lat, cell):
    """1 where there is water around Jerusalem. The land itself drops below sea level here, so the open sea comes
    from the coastline and the lakes from their dead-flat surfaces."""
    if cell > 500: w = (coast(lon, lat) < 0.5)
    else: w = (e <= 0.2) & (lon < 35.15)
    gy, gx = np.gradient(e, cell); flat = gaussian_filter((np.hypot(gx, gy) < 0.004).astype("f"), 2) > 0.8
    w |= flat & (e < -385) & (lon > 35.3) & (lon < 35.65) & (lat > 31.0) & (lat < 31.85)     # Dead Sea
    w |= flat & (e < -200) & (e > -225) & (lon > 35.45) & (lon < 35.68) & (lat > 32.68) & (lat < 32.92)  # Sea of Galilee
    return w.astype("f")


def site_level(site, L):
    lat0, lon0 = SITES[site]; d = SPANS[L] / (2 * math.pi * R * math.cos(math.radians(lat0)))
    g = (np.arange(SIZE) + 0.5) / SIZE - 0.5
    X, Y = np.meshgrid(mx(lon0) + g * d, my(lat0) + g * d)
    lon, lat = lonlat(X, Y); cell = SPANS[L] * 1000 / SIZE
    e = sample("dem", DEMZ[L], X, Y)
    if site == "r":
        h = SIZE if L == 0 else 700; c0 = (SIZE - h) // 2; box = np.s_[c0:c0 + h, c0:c0 + h]      # the island sits in the middle
        photo, land = rapa_photo(lon[box], lat[box]); col = np.zeros((SIZE, SIZE, 3), np.uint8); col[:] = (24, 44, 78); col[box] = photo
        w = np.ones_like(e) if L < 3 else (e < 4).astype("f"); w[box] = (land < 0.5); w = w.astype("f")
        col[e >= 4] = (70, 84, 52) if L >= 3 else (24, 44, 78); col[box] = photo                             # other islands: height only
        off = cv2.distanceTransform((w > 0.5).astype(np.uint8), cv2.DIST_L2, 5) * cell / 1000                # km from the shore
        shelf = -3 - 70 * off ** 1.25; bay = (lon > -144.372) & (lon < -144.318) & (lat > -27.627) & (lat < -27.592)
        e = np.where(w > 0.5, np.where(bay, np.maximum(shelf * 0.6, -26), np.minimum(np.maximum(shelf, -6000), np.where(off > 6, e, 0))), np.maximum(rapa_heights(lon, lat), 2))
    else:
        w = water(site, e, lon, lat, cell); col = np.clip(sample("s2", SATZ[L], X, Y), 0, 255).astype(np.uint8)
    Image.fromarray(col).save(f"{OUT}/{site}{L}-col.jpg", quality=88, optimize=True)
    Image.fromarray(relief(gaussian_filter(e, 0.8), cell)).save(f"{OUT}/{site}{L}-rel.jpg", quality=88, subsampling=0, optimize=True)
    depth = np.where(e < 0, e, -2)
    if site == "j":                          # fine height tiles have a flat sea; take the seabed from the globe (run "globe" first)
        bed = np.load(f"{CACHE}/seabed.npy").astype("f")
        depth = cv2.remap(bed, ((lon + 180) / 360 * 8192 - 0.5).astype("f"), ((90 - lat) / 180 * 4096 - 0.5).astype("f"), cv2.INTER_CUBIC)
        shore = cv2.distanceTransform((w > 0.5).astype(np.uint8), cv2.DIST_L2, 5) * cell / 1000
        depth = np.minimum(gaussian_filter(depth, max(0.8, 5000 / cell / 2)) * (1 - np.exp(-shore / 4)), -4)
        depth = np.where((lon > 35.2) & (lat > 29.5) & (lat < 33.3) & (lon < 36), -160, depth)
    Image.fromarray(np.where(w > 0.5, depth_code(depth), 0).astype(np.uint8)).save(f"{OUT}/{site}{L}-wat.png", optimize=True)
    print(site, L, f"{cell:.1f} m/px  land {100 * (1 - w.mean()):.1f}%  height {e.min():.0f}..{e.max():.0f} m", flush=True)


def fill(v, ok):
    """Smoothly fill the gaps in v from the valid pixels around them (push-pull pyramid)."""
    lv = [(np.where(ok, v, 0).astype("f"), ok.astype("f"))]
    while min(lv[-1][0].shape) > 4: a, w = lv[-1]; lv.append((cv2.pyrDown(a), cv2.pyrDown(w)))
    out = lv[-1][0] / np.maximum(lv[-1][1], 1e-6)
    for a, w in lv[-2::-1]:
        up = cv2.pyrUp(out, dstsize=(a.shape[1], a.shape[0])); k = np.clip(w, 0, 1); out = np.where(w > 1e-3, a / np.maximum(w, 1e-3), up) * k + up * (1 - k)
    return out


def seabed(e, wet):
    """The public height tiles are flat zero in whole one-degree blocks along many coasts. Rebuild the seabed there
    from the real depths further out, shoaling toward the shore."""
    ok = wet & (e < -9); s = fill(np.where(wet, e, -4), ok | ~wet)
    return np.minimum(np.where(ok, e, s), -4)


def globe():
    W, H, K = 8192, 4096, 512                    # in strips of K rows, to stay light on memory
    lon = ((np.arange(W) + 0.5) / W * 360 - 180).astype("f"); X = (mx(lon) * 8192 - 0.5).astype("f")
    m = mosaic("dem", 5, 0, 31, 0, 31); rgb = np.asarray(Image.open(f"{OUT}/earth-8k.jpg").convert("RGB"))
    e = np.zeros((H, W), np.float32); wat = np.zeros((H, W), np.uint8)
    for k in range(0, H, K):
        lat = (90 - (np.arange(k, k + K) + 0.5) / H * 180).astype("f"); LO, LA = np.meshgrid(lon, lat); c = rgb[k:k + K].astype("f")
        _, Y = np.meshgrid(X, (my(lat) * 8192 - 0.5).astype("f"))
        s = cv2.remap(m, np.broadcast_to(X, (K, W)).copy(), Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        s[np.abs(lat) > 84.5] = 0; land = coast(LO, LA)
        lake = (c[..., 2] > c[..., 0] * 1.35) & (c.sum(2) < 150) & (land > 0.5) & (np.abs(LA) < 66)
        wat[k:k + K] = np.where(lake, 2, np.where(land < 0.5, 1, 0)); e[k:k + K] = s
    del m, rgb
    bed = seabed(e, wat == 1); np.save(f"{CACHE}/seabed.npy", bed.astype(np.float16))
    wat = np.where(wat == 2, depth_code(np.float32(-120)), np.where(wat == 1, depth_code(bed), 0)).astype(np.uint8)
    Image.fromarray(wat).save(f"{OUT}/globe-wat.png", optimize=True)
    Image.fromarray(relief(gaussian_filter(e, 0.7), 4891 * 0.35)).save(f"{OUT}/globe-rel.jpg", quality=86, subsampling=0, optimize=True)
    print("globe land", round(float((wat == 0).mean()), 3), flush=True)


# Judaea and Samaria about AD 30 (approximate, from the channel's "Where Jesus Walked" regions: frontiers after
# Josephus, War 3.3). The sea edge comes from the real coastline, the eastern edge follows the Jordan.
JORDAN = [(35.552, 32.36), (35.565, 32.28), (35.575, 32.20), (35.548, 32.12), (35.532, 32.08), (35.520, 31.97), (35.540, 31.86), (35.553, 31.76)]
REGIONS = {
    "judaea": [(34.5, 32.22), (34.85, 32.20), (35.0, 32.10), (35.15, 32.05), (35.30, 32.05), (35.45, 32.07), *JORDAN[4:], (35.47, 31.62), (35.45, 31.46),
               (35.39, 31.46), (35.20, 31.52), (35.05, 31.55), (34.90, 31.62), (34.65, 31.75), (34.4, 31.85)],
    "samaria": [(34.60, 32.62), (34.93, 32.62), (35.12, 32.65), (35.20, 32.60), (35.30, 32.56), (35.40, 32.57), (35.42, 32.42), *JORDAN[:5],
                (35.45, 32.07), (35.30, 32.05), (35.15, 32.05), (35.0, 32.10), (34.85, 32.20), (34.5, 32.22)],
}
REGION_SPAN = 260
def regions():
    n = 1024; lat0, lon0 = SITES["j"]; d = REGION_SPAN / (2 * math.pi * R * math.cos(math.radians(lat0))); out = []
    g = (np.arange(n) + 0.5) / n - 0.5; X, Y = np.meshgrid(mx(lon0) + g * d, my(lat0) + g * d); lon, lat = lonlat(X, Y)
    e = sample("dem", 9, X, Y); dry = ((e > 0.2) | (lon > 35.1)).astype("f")
    for name, pts in REGIONS.items():
        q = [((mx(o) - mx(lon0)) / d + 0.5, (my(a) - my(lat0)) / d + 0.5) for o, a in pts]; m = np.zeros((n, n), np.uint8)
        cv2.fillPoly(m, [np.round(np.array(q, float) * n * 16).astype(np.int32)], 255, shift=4); out.append(gaussian_filter(m / 255.0 * dry, 2.2))
    city = np.hypot((lon - lon0) * math.cos(math.radians(lat0)), lat - lat0) * 111.2; out.append(1 / (1 + np.exp((city - 1.6) / 0.25)))
    Image.fromarray((np.dstack(out) * 255).astype(np.uint8)).save(f"{OUT}/j-regions.png", optimize=True); print("regions", flush=True)


def mesh(site):
    g = json.load(open(os.path.join(HERE, "..", "src", "stage", "grid.json")))
    r = [0.0]
    for upto, step in g["rings"]:
        while r[-1] < upto: r.append(r[-1] + max(g["inner"], r[-1] * step))
    r = np.array(r); r[-1] = math.pi * R; segs = g["segments"]
    lat0, lon0 = (math.radians(v) for v in SITES[site])
    a = (r / R)[:, None]; th = (np.arange(segs) / segs * 2 * math.pi)[None]
    la = np.arcsin(np.clip(math.sin(lat0) * np.cos(a) + math.cos(lat0) * np.sin(a) * np.cos(th), -1, 1))
    lo = lon0 + np.arctan2(np.sin(th) * np.sin(a) * math.cos(lat0), np.cos(a) - math.sin(lat0) * np.sin(la))
    la, lo = np.degrees(la), np.degrees(lo); e = np.zeros_like(la)
    dx = (lo - math.degrees(lon0) + 180) % 360 - 180; X = mx(math.degrees(lon0)) + dx / 360; Y = my(la); done = np.zeros_like(la, bool)
    for L in range(6):
        half = SPANS[L] / 2 * 0.97; sel = (np.repeat(r[:, None], segs, 1) < half) & ~done
        rows = np.where(sel.any(1))[0]
        if not len(rows): continue
        i0, i1 = rows[0], rows[-1] + 1
        v = sample("dem", DEMZ[L], X[i0:i1], Y[i0:i1]); e[i0:i1] = np.where(sel[i0:i1], v, e[i0:i1]); done |= sel
    far = ~done; m = mosaic("dem", 5, 0, 31, 0, 31); m = cv2.GaussianBlur(m, (0, 0), 1.5)
    v = cv2.remap(m, ((X % 1) * 8192 - 0.5).astype("f"), (Y * 8192 - 0.5).astype("f"), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    e = np.where(far, np.where(np.abs(la) > 84, 0, v), e)
    if site == "r":                                                  # the sea is flat
        near = r < 9; ld = np.zeros_like(e); ld[near] = rapa_photo(lo[near], la[near])[1]
        e = np.where(ld > 0.5, np.maximum(rapa_heights(lo, la), 2), np.where(near[:, None], 0, np.maximum(e, 0)))
    else:
        sea = coast(lo.astype("f"), la.astype("f")) < 0.5; e = np.where(sea | ((e < 0) & (lo < 35.15)), 0, e)
        e = np.where((e < 0) & ~((lo > 35.0) & (lo < 36.2) & (la > 29.5) & (la < 33.3)), 0, e)
    np.round(e).astype("<i2").tofile(f"{OUT}/{site}-mesh.bin")
    print("mesh", site, e.shape, "rings x segments", f"{e.min():.0f}..{e.max():.0f} m", flush=True)


# The line of the Old City's present walls (built 1537-41), gate to gate.
WALLS = [(31.77655, 35.22760), (31.77905, 35.22655), (31.77975, 35.22690), (31.78060, 35.22880), (31.78160, 35.23035), (31.78190, 35.23170), (31.78280, 35.23380), (31.78325, 35.23560), (31.78310, 35.23690),
         (31.78085, 35.23695), (31.77930, 35.23712), (31.77592, 35.23753), (31.77583, 35.23560), (31.77480, 35.23440), (31.77440, 35.23290), (31.77290, 35.23110), (31.77250, 35.22930), (31.77215, 35.22830), (31.77440, 35.22770)]


def city():
    """Every building within about three kilometres of the Old City, from OpenStreetMap by way of OpenFreeMap's
    vector tiles, stood on the real ground. Where nobody has recorded a height it gets two to four storeys."""
    import glob, mapbox_earcut as earcut, mapbox_vector_tile as mvt
    lat0, lon0 = SITES["j"]; kx, ky = math.cos(math.radians(lat0)) * 111.32 * 1000, 110.88 * 1000
    old = np.array([((o - lon0) * kx, (a - lat0) * ky) for a, o in WALLS])
    dz = DEMZ[0]; q = np.linspace(-3400, 3400, 1361); GX, GY = np.meshgrid(q, q)
    ground = sample("dem", dz, mx(lon0 + GX / kx), my(lat0 + GY / ky))
    at = lambda x, y: cv2.remap(ground, ((np.asarray(x, "f") + 3400) / 5).reshape(-1, 1), ((np.asarray(y, "f") + 3400) / 5).reshape(-1, 1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0]
    V, I, count, rng = [], [], 0, np.random.default_rng(7); base = 0
    def solid(rings, h, kind, low=0.0):
        """Walls and roof. Vertex: x, z, ground height, height above ground (all 0.1 m), shade 0..255, kind."""
        nonlocal base
        shade = int(rng.integers(70, 256)); g = at(rings[0][:, 0], rings[0][:, 1]); lo, hi = float(g.min()) - 2, float(np.median(g)) + h
        for r in rings:
            r = r[:-1] if np.allclose(r[0], r[-1]) else r; n = len(r)
            for i in range(n):
                a, b = r[i], r[(i + 1) % n]
                for p, y in ((a, lo + low), (b, lo + low), (b, hi), (a, hi)): V.append((p[0], -p[1], lo, y - lo, shade, kind))
                I.extend((base, base + 1, base + 2, base, base + 2, base + 3)); base += 4
        flat = np.concatenate([r[:-1] if np.allclose(r[0], r[-1]) else r for r in rings]); ends = np.cumsum([len(r) - (1 if np.allclose(r[0], r[-1]) else 0) for r in rings]).astype(np.uint32)
        tri = earcut.triangulate_float64(flat.astype(np.float64), ends)
        for p in flat: V.append((p[0], -p[1], lo, hi - lo, shade, kind))
        I.extend(int(t) + base for t in tri); base += len(flat)
    n = 2 ** 14
    for f in sorted(glob.glob(f"{CACHE}/ofm/14-*.pbf")):
        tx, ty = (int(v) for v in os.path.basename(f)[3:-4].split("-"))
        layer = mvt.decode(open(f, "rb").read(), default_options={"y_coord_down": True}).get("building")
        if not layer: continue
        for ft in layer["features"]:
            h = float(ft["properties"].get("render_height") or 5); g = ft["geometry"]
            for poly in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]):
                c = np.mean(np.array(poly[0][:-1], float), 0)
                if not (0 <= c[0] < 4096 and 0 <= c[1] < 4096): continue
                rings = []
                for r in poly:
                    r = np.array(r, float); lo = (tx + r[:, 0] / 4096) / n * 360 - 180
                    la = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * (ty + r[:, 1] / 4096) / n)))); rings.append(np.stack([(lo - lon0) * kx, (la - lat0) * ky], 1))
                m = rings[0].mean(0); d = math.hypot(*m)
                x, y = rings[0][:, 0], rings[0][:, 1]; area = abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2
                if d > 3100 or area < (12 if d < 900 else 60): continue
                inside = cv2.pointPolygonTest(old.astype("f"), (float(m[0]), float(m[1])), False) > 0
                if h <= 5: h = float(rng.uniform(6, 12) if inside else rng.uniform(7, 15))
                solid(rings, h, 1 if inside else 0); count += 1
    for i in range(len(old)):                                         # the walls, about twelve metres high
        a, b = old[i], old[(i + 1) % len(old)]; L = math.hypot(*(b - a)); u = (b - a) / L; w = np.array([-u[1], u[0]]) * 1.8; k = max(1, int(L // 28))
        for j in range(k):
            p, q2 = a + (b - a) * j / k, a + (b - a) * (j + 1) / k; solid([np.array([p - w, q2 - w, q2 + w, p + w])], 13, 2)
        solid([np.array([a + 6 * np.array([math.cos(t), math.sin(t)]) for t in np.linspace(0, 2 * math.pi, 9)[:-1]])], 17, 2)
    dome = ((35.23530 - lon0) * kx, (31.77803 - lat0) * ky); g = float(at([dome[0]], [dome[1]])[0])      # the gold dome everybody knows the city by
    for i in range(8):
        for j in range(20):
            for p, t in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)):
                e, t = p / 8 * math.pi / 2, t / 20 * 2 * math.pi; V.append((dome[0] + 11 * math.cos(e) * math.cos(t), -(dome[1] + 11 * math.cos(e) * math.sin(t)), g, 15 + 16 * math.sin(e), 255, 3))
            I.extend((base, base + 1, base + 2, base, base + 2, base + 3)); base += 4
    v = np.array(V, np.float64); out = np.zeros((len(v), 6), "<i2"); out[:, :4] = np.round(v[:, :4] * 10); out[:, 4:] = v[:, 4:]
    ix = np.array(I, "<u4"); head = np.array([len(v), len(ix)], "<u4")
    open(f"{OUT}/j-city.bin", "wb").write(head.tobytes() + out.tobytes() + ix.tobytes())
    print(f"city: {count} buildings, {len(v)} points, {len(ix) // 3} triangles", flush=True)
    k = 0.45; plan = np.full((1000, 1000), 30, np.uint8)
    for t in v[ix.reshape(-1, 3)][:, :, :]:
        if abs(t[:, :2]).max() < 1100 and t[:, 3].min() > 3: cv2.fillPoly(plan, [np.round(t[:, :2] * k + [550, 500]).astype(np.int32)], int({0: 110, 1: 190, 2: 255, 3: 255}[int(t[0, 5])]))
    cv2.imwrite(f"{CACHE}/city-plan.png", plan)


if __name__ == "__main__":
    for k in ("s2", "dem"): os.makedirs(f"{CACHE}/{k}", exist_ok=True)
    if "globe" in WANT: globe()
    for s in "jr":
        if s in WANT:
            for L in range(6): site_level(s, L)
    if "regions" in WANT: regions()
    if "city" in WANT: city()
    if "mesh" in WANT:
        for s in "jr": mesh(s)
