"""Satellite colour, heights and sea floor for every place in the film, the four rivers, and the lost river systems.

    python map/build_map.py CACHE_DIR OUT_DIR [area ... | rivers | nets]

Sources
  Sentinel-2 cloudless 2016, EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016)
  Terrain Tiles (SRTM, ETOPO1 and others), https://registry.opendata.aws/terrain-tiles/
  Natural Earth river lines, public domain

For each area: NAME.json (its corners in web-mercator 0..1), NAME-col.jpg (colour), NAME-rel.jpg (R,G slope east/north,
B openness), NAME-wat.png (water), NAME.hgt (float32 metres, coarser). gulf.flo: the same grid as gulf.hgt, with the sea
floor in place of the water. Rivers: way-NAME.f64 (latitude, longitude, evenly spaced) and way-NAME.png on the "world"
area (R glow round the line, G share of the way along it). NAME-net.png: a river system worked out from the heights alone:
where rain falling on every spot would run (R how big the stream is, G how far along the way to the sea).
The Tigris and Euphrates are the real rivers. The Karun and the dry river are led along the real valley floors between known
places. The rivers on the floor of the Gulf are worked out from today's depths: nobody knows their true courses.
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

MEET, KARUN, GOLD = (29.55, 49.00), (31.93, 49.92), (23.503, 40.860)      # where the four come together, under the Gulf; the Karun in its mountains; the gold mine of Mahd adh-Dhahab
def around(p, km):                              # a square of that many kilometres
    d = km * 1000 / (2 * math.pi * R * math.cos(math.radians(p[0]))) / 2; x, y = float(mx(p[1])), float(my(p[0])); return (x - d, x + d, y - d, y + d)
def box(w, e, s, n): return (float(mx(w)), float(mx(e)), float(my(n)), float(my(s)))
#        corners                        colour zoom, height zoom, pixels across, height samples across
AREAS = {
    "world": (box(24, 66, 8, 44), 8, 7, 5120, 1500), "meso": (box(37.5, 49.5, 29.3, 39.3), 10, 9, 5120, 1700), "gulf": (box(45.5, 57.5, 23.5, 31.5), 10, 8, 5120, 1700),
    "arabia": (box(37.0, 49.2, 21.3, 31.3), 10, 9, 5120, 1700), "karun": (around(KARUN, 170), 12, 11, 4608, 1700), "mahd": (around(GOLD, 90), 12, 11, 4096, 1500),
}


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


# ---- the four rivers ----
def natural_earth():
    d = f"{CACHE}/rivers"; os.makedirs(d, exist_ok=True); z = f"{d}/rivers.zip"
    if not os.path.exists(z): subprocess.run(["curl", "-s", "-f", "--retry", "5", "-o", z, RIVERS], check=True)
    if not glob.glob(d + "/*.shp"): zipfile.ZipFile(z).extractall(d)
    import shapefile
    r = shapefile.Reader(glob.glob(d + "/*.shp")[0], encoding="utf8"); names = [x[0] for x in r.fields[1:]]; out = {}
    for q in r.iterShapeRecords():
        n = dict(zip(names, q.record))["rivernum"]
        if n in (120, 135, 62, 65, 69, 94):
            b = q.shape.bbox
            if b[0] > 36 and b[2] < 50 and b[1] > 29 and b[3] < 41: p = list(q.shape.parts) + [len(q.shape.points)]; out.setdefault(n, []).extend(np.array(q.shape.points[p[i]:p[i + 1]]) for i in range(len(p) - 1))
    return out


def chain(parts, start, end):
    """Joins loose stretches of a river into one line from start to end, by the shortest way through them."""
    P = np.concatenate(parts); n = len(P); I, J, D = [], [], []; k = 0; scale = np.array([math.cos(math.radians(34)), 1.0])
    for p in parts: d = np.hypot(*((p[1:] - p[:-1]) * scale).T); I += list(range(k, k + len(p) - 1)); J += list(range(k + 1, k + len(p))); D += list(d + 1e-9); k += len(p)
    t = cKDTree(P * scale)
    for i, near in enumerate(t.query_ball_point(P * scale, 0.35)):                                         # small gaps, where a lake or a reservoir breaks the line
        for j in near:
            if j > i + 1: I.append(i); J.append(j); D.append(4 * float(np.hypot(*((P[i] - P[j]) * scale))) + 1e-9)
    g = coo_matrix((D, (I, J)), shape=(n, n)).tocsr(); a = t.query(np.array([start[1], start[0]]) * scale)[1]; b = t.query(np.array([end[1], end[0]]) * scale)[1]; dist, pre = dijkstra(g, directed=False, indices=a, return_predecessors=True); q = [b]
    if not np.isfinite(dist[b]): raise SystemExit("a river does not hold together")
    while q[-1] != a: q.append(pre[q[-1]])
    return [(P[i][1], P[i][0]) for i in q[::-1]]


def valley(points, km, zoom, pull):
    """The way water would go between known places: along the lowest ground."""
    line = []
    for a, b in zip(points[:-1], points[1:]):
        pad = 0.10 + 0.25 * max(abs(a[0] - b[0]), abs(a[1] - b[1])); w, e, s, n = min(a[1], b[1]) - pad, max(a[1], b[1]) + pad, min(a[0], b[0]) - pad, max(a[0], b[0]) + pad; W = max(24, int((e - w) * 96 / km)); H = max(24, int((n - s) * 111 / km)); lon, lat = np.meshgrid(np.linspace(w, e, W), np.linspace(n, s, H))
        z = gaussian_filter(sample("dem", zoom, mx(lon), my(lat)), 0.7); low = z - gaussian_filter(minimum_filter(z, int(9 / km) | 1), 2); cost = 1 + (np.clip(low, 0, None) / pull) ** 1.6; idx = np.arange(H * W).reshape(H, W); I, J, D = [], [], []
        for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
            p = idx[: H - dy, max(0, -dx): W - max(0, dx)]; q = idx[dy:, max(0, dx): W + min(0, dx)]; I.append(p.ravel()); J.append(q.ravel()); D.append((cost.ravel()[p.ravel()] + cost.ravel()[q.ravel()]) * 0.5 * math.hypot(dx, dy))
        g = coo_matrix((np.concatenate(D), (np.concatenate(I), np.concatenate(J))), shape=(H * W, H * W)).tocsr(); at = lambda p: idx[int(np.clip(round((n - p[0]) / (n - s) * (H - 1)), 0, H - 1)), int(np.clip(round((p[1] - w) / (e - w) * (W - 1)), 0, W - 1))]
        _, pre = dijkstra(g, directed=False, indices=at(a), return_predecessors=True); q = [at(b)]
        while q[-1] != at(a): q.append(pre[q[-1]])
        line += [(float(lat.ravel()[i]), float(lon.ravel()[i])) for i in q[::-1]][:-1]
    return line + [points[-1]]


MOUTH = [(29.90, 48.62), (29.74, 48.82), MEET]                                                            # from today's river mouth on, under the sea
def spaced(points, n, soft, wobble=0.0):
    p = np.array([(float(mx(o)), float(my(a))) for a, o in points]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; keep = np.r_[True, np.diff(s) > 0]; p, s = p[keep], s[keep]; u = np.linspace(0, s[-1], n * 4); q = np.stack([np.interp(u, s, p[:, k]) for k in (0, 1)], 1); a, b = q[0].copy(), q[-1].copy()
    if soft: q = gaussian_filter(q, (soft * 4, 0), mode="nearest")
    if wobble: q += gaussian_filter(np.random.default_rng(5).normal(size=q.shape), (22, 0)) * wobble * np.minimum(1, np.minimum(np.arange(n * 4), n * 4 - 1 - np.arange(n * 4)) / 160)[:, None]
    q[0], q[-1] = a, b; s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; u = np.linspace(0, s[-1], n); return np.stack([np.interp(u, s, q[:, k]) for k in (0, 1)], 1)


# the dead river: from the Hijaz mountains near Medina down Wadi al-Rummah, under the Thuwayrat and Dahna sands, out along Wadi al-Batin to Kuwait
DRY = [(24.95, 39.95), (25.42, 40.55), (25.70, 41.35), (25.84, 42.19), (25.86, 43.07), (25.95, 43.55), (26.20, 43.97), (26.52, 44.42), (27.00, 44.92), (27.62, 45.40), (28.43, 45.97), (29.08, 46.55), (29.52, 46.90), (29.93, 47.22)]
def rivers():
    ne = natural_earth(); qurna = (30.98, 47.45); shatt = chain(ne[94], qurna, (29.96, 48.53))
    lines = {"tigris": (chain(ne[120] + ne[135], (38.42, 39.17), qurna) + shatt + MOUTH, 1.2, 0), "euphrates": (chain(ne[65] + ne[69] + ne[62], (40.18, 41.45), qurna) + shatt + MOUTH, 1.2, 0),
             "karun": (valley([(32.42, 50.13), (32.02, 50.63), (31.598, 50.472), (31.805, 50.090), (32.053, 49.607), (32.029, 49.402), (32.266, 48.932)], 0.35, 11, 18) + [(32.05, 48.85), (31.86, 48.90), (31.65, 48.88), (31.48, 48.80), (31.32, 48.67), (31.10, 48.62), (30.88, 48.42), (30.68, 48.30), (30.43, 48.17), (30.33, 48.24), (30.18, 48.38)] + MOUTH, 2.0, 1.2e-5),
             "pishon": (valley(DRY, 1.4, 8, 14) + [(29.95, 47.62), (29.78, 48.02), (29.62, 48.45), MEET], 5.0, 0)}
    X, Y, _, _, cell = grid("world", 2560); h, w = X.shape; x0, x1, y0, y1 = AREAS["world"][0]
    for name, (points, soft, wob) in lines.items():
        q = spaced(points, 2400, soft, wob); lat, lon = lat_of(q[:, 1]), q[:, 0] * 360 - 180; np.stack([lat, lon], 1).astype("<f8").tofile(f"{OUT}/way-{name}.f64")
        px = np.stack([(q[:, 0] - x0) / (x1 - x0) * w, (q[:, 1] - y0) / (y1 - y0) * h], 1); yy, xx = np.mgrid[0:h, 0:w]; d, i = cKDTree(px).query(np.stack([xx.ravel() + .5, yy.ravel() + .5], 1), distance_upper_bound=45000 / cell, workers=4)
        km = np.where(np.isinf(d), 999, d * cell / 1000).reshape(h, w); share = np.where(i >= len(px), 0, i / (len(px) - 1)).reshape(h, w); Image.fromarray(np.dstack([255 * np.exp(-(km / 7.5) ** 1.15), 255 * share, 0 * km]).astype(np.uint8)).save(f"{OUT}/way-{name}.png")
        la, lo = np.radians(lat), np.radians(lon); print(f"{name}: {2 * R * np.arcsin(np.sqrt(np.sin(np.diff(la) / 2) ** 2 + np.cos(la[:-1]) * np.cos(la[1:]) * np.sin(np.diff(lo) / 2) ** 2)).sum() / 1000:.0f} km as drawn", flush=True)


# ---- the river systems, worked out from the heights ----
def drain(z, outlet):
    """Fills hollows from the outlet up, then lets rain run down. Returns how much water passes each spot, and how far it still has to go."""
    H, W = z.shape; Z = z.ravel().tolist(); done = bytearray(H * W); down = [-1] * (H * W); order = []; heap = []; steps = [0] * (H * W)
    for o in outlet: heapq.heappush(heap, (Z[o], o)); done[o] = 1
    near = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    while heap:
        v, i = heapq.heappop(heap); order.append(i); y, x = divmod(i, W); s = steps[i] + 1
        for dy, dx in near:
            b, a = y + dy, x + dx
            if 0 <= b < H and 0 <= a < W:
                j = b * W + a
                if not done[j]: done[j] = 1; down[j] = i; steps[j] = s; q = Z[j]; heapq.heappush(heap, (q if q > v else v + 1e-4, j))
    rain = np.ones(H * W); flow = rain.tolist()
    for i in reversed(order):
        j = down[i]
        if j >= 0: flow[j] += flow[i]
    return np.array(flow).reshape(H, W), np.array(steps, "f").reshape(H, W)


def noise(shape, scales, seed=3):
    r = np.random.default_rng(seed); out = np.zeros(shape, "f")
    for s, a in scales: n = gaussian_filter(r.normal(size=shape).astype("f"), s); out += a * n / n.std()
    return out


def nets():
    def lay(z, name, depth):                                    # presses a known river into the heights, so that the water finds it
        x0, x1, y0, y1 = AREAS[depth[1]][0]; H, W = z.shape; p = np.fromfile(f"{OUT}/way-{name}.f64", "<f8").reshape(-1, 2); q = np.stack([(mx(p[:, 1]) - x0) / (x1 - x0) * W, (my(p[:, 0]) - y0) / (y1 - y0) * H], 1); q = q[(q[:, 0] > 1) & (q[:, 1] > 1) & (q[:, 0] < W - 2) & (q[:, 1] < H - 2)]
        m = np.zeros((H, W), np.uint8); cv2.polylines(m, [np.round(q).astype(np.int32).reshape(-1, 1, 2)], False, 1, 1); return np.where(m > 0, z - depth[0] - 20 * np.linspace(0, 1, 1)[0], z), q
    def save(name, flow, far, big, thin, w, keep=None):
        s = np.clip((np.log(flow) - math.log(thin)) / (math.log(big) - math.log(thin)), 0, 1); s = s if keep is None else s * keep; k = 2; line = cv2.resize(s.astype("f"), None, fx=k, fy=k, interpolation=cv2.INTER_LINEAR)
        wide = np.maximum.reduce([gaussian_filter(np.where(s > a, s, 0).astype("f"), g) * f for a, g, f in ((0.02, 0.55, 1.8), (0.45, 1.0, 2.4), (0.75, 1.7, 3.2))]); line = np.clip(cv2.resize(wide, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), 0, 1)
        Image.fromarray(np.dstack([255 * line, cv2.resize(255 * np.clip(far, 0, 1).astype("f"), None, fx=k, fy=k), 0 * line]).astype(np.uint8)).save(f"{OUT}/{name}-net.png"); print(name, "river system", line.shape, f"{100 * (s > 0).mean():.1f}% streams", flush=True)
    j = json.load(open(f"{OUT}/arabia.json")); z = np.fromfile(f"{OUT}/arabia.hgt", "<f4").reshape(j["hh"], j["hw"]); z = cv2.resize(z, None, fx=0.82, fy=0.82, interpolation=cv2.INTER_AREA); z = z + noise(z.shape, ((1.5, 1.2), (6, 2.0))); z, q = lay(z, "pishon", (90, "arabia")); H, W = z.shape
    end = q[-1] if len(q) else (W - 5, 60); o = int(round(min(end[1], H - 2))) * W + int(round(min(end[0], W - 2))); flow, far = drain(z, [o] + [k * W + W - 1 for k in range(H)] + [k * W for k in range(H)] + list(range(W)) + [(H - 1) * W + k for k in range(W)])
    # which rain ends up in the dry river: follow it up from its lowest point
    m = np.zeros((H, W), np.uint8); cv2.polylines(m, [np.round(q).astype(np.int32).reshape(-1, 1, 2)], False, 1, 1); d = cv2.distanceTransform(1 - m, cv2.DIST_L2, 5); keep = np.exp(-(d / 95) ** 2.2); save("arabia", flow, far / max(1, far[m > 0].max()), 60000, 260, W, keep)
    j = json.load(open(f"{OUT}/gulf.json")); z = np.fromfile(f"{OUT}/gulf.flo", "<f4").reshape(j["hh"], j["hw"]); z = cv2.resize(z, None, fx=0.82, fy=0.82, interpolation=cv2.INTER_AREA); land = z > 0; z = gaussian_filter(z, 1.0) + np.where(land, 0, noise(z.shape, ((1.6, 0.35), (5, 0.9), (16, 1.6)))); H, W = z.shape
    for n in ("tigris", "karun", "pishon"): z, _ = lay(z, n, (6, "gulf"))
    x0, x1, y0, y1 = AREAS["gulf"][0]; hx, hy = (float(mx(56.9)) - x0) / (x1 - x0) * W, (float(my(26.3)) - y0) / (y1 - y0) * H; flow, far = drain(z, [int(hy) * W + int(min(hx, W - 2))]); save("gulf", flow, far / np.percentile(far[~land], 99), 90000, 220, W, gaussian_filter((~land).astype("f"), 2))


if __name__ == "__main__":
    for k in ("s2", "dem"): os.makedirs(f"{CACHE}/{k}", exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    for n in AREAS:
        if not WANT or n in WANT: area(n)
    if not WANT or "rivers" in WANT: rivers()
    if not WANT or "nets" in WANT: nets()
