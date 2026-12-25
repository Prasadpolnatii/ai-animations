"""The board: real land and sea from India to Ethiopia, cut into 72 x 140 blocks, and the Persian Empire on it.

    python map/board_map.py CACHE_DIR OUT_DIR

Heights and sea floor: Terrain Tiles (SRTM, ETOPO1 and others). Coasts and lakes: Natural Earth, public domain.
The empire's outline is drawn by hand after the usual maps of about 480 BC. Its 127 provinces are our own division:
nobody knows the real borders, the Bible gives only the number (Esther 1:1).

Block (i, j): i counts from south to north (8 to 44 degrees north), j from east to west (91 to 14 degrees east).
    heights.f32   (1401 x 721) metres, 10 steps to a block     land.u8  the same grid, 255 = land
    blocks.u8     (140 x 72 x 2) province 0-127 (0 = outside the empire), share of land
"""
import concurrent.futures as cf, io, math, pathlib, subprocess, sys, zipfile
import cv2, numpy as np, shapefile
from PIL import Image
from scipy.cluster.vq import kmeans2
from scipy.ndimage import gaussian_filter, map_coordinates

CACHE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); CACHE.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
NI, NJ, K, EAST, SOUTH, DLON, DLAT, Z = 72, 140, 10, 91.0, 8.0, 0.55, 0.5, 6
EMPIRE = [(22.6, 40.4), (25.5, 41.8), (29, 41.6), (34, 42.2), (38, 41.2), (41.5, 41.7), (46, 41.9), (48.5, 42.0), (49.6, 40.4), (48.9, 38.6), (51, 36.6), (54, 36.9), (53.8, 39.6), (58, 41.9), (60, 43.2), (64, 42.4), (69, 41), (71, 38.6), (72.6, 36.5), (73.6, 34.2),
          (73.2, 31), (71.6, 28.5), (70.2, 25), (68.3, 23.5), (62, 25.0), (57.3, 25.4), (56.3, 26.8), (52.5, 27.2), (50.0, 29.9), (48, 29.6), (46, 30.5), (42, 33), (39, 33.8), (36.6, 31.8), (35, 29.4), (34, 27.8), (35.6, 24), (37.4, 21), (36.5, 17.5), (32.5, 16.0), (30.3, 17.6), (30, 22), (29, 25),
          (27.5, 29), (22, 30), (19.8, 31), (20.3, 33.0), (23, 33.0), (25, 31.9), (29, 31.2), (31, 31.9), (34.2, 31.4), (35.4, 34.5), (35.7, 36.2), (32.5, 35.9), (30.5, 36.2), (27.2, 36.5), (26.0, 38.5), (25.9, 40.0), (23.6, 39.9)]

mx = lambda lon: (np.asarray(lon, float) + 180) / 360
def my(lat): s = np.sin(np.radians(lat)); return 0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)

def terrain():
    n = 2 ** Z; x0, x1 = int(mx(EAST - NJ * DLON) * n), int(mx(EAST) * n); y0, y1 = int(my(SOUTH + NI * DLAT) * n), int(my(SOUTH) * n)
    def one(x, y):
        f = CACHE / f"{Z}_{x}_{y}.png"
        if not f.exists() or f.stat().st_size < 80: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-o", str(f), f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png"], check=True)
        a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32); return x, y, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    big = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    with cf.ThreadPoolExecutor(12) as ex:
        for x, y, a in ex.map(lambda p: one(*p), [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]): big[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a
    return gaussian_filter(big, 1.0), x0, y0, n

def shapes(name):
    f = CACHE / f"{name}.zip"
    if not f.exists(): subprocess.run(["curl", "-s", "-f", "--retry", "5", "-o", str(f), f"https://naturalearth.s3.amazonaws.com/10m_physical/{name}.zip"], check=True)
    z = zipfile.ZipFile(f); rd = {e: io.BytesIO(z.read(f"{name}.{e}")) for e in ("shp", "shx", "dbf")}; return shapefile.Reader(**rd)

def main():
    big, x0, y0, n = terrain(); W, H = NI * K + 1, NJ * K + 1; lat = SOUTH + np.arange(W) * DLAT / K; lon = EAST - np.arange(H) * DLON / K; LO, LA = np.meshgrid(lon, lat, indexing="ij")
    h = map_coordinates(big, [(my(LA) * n - y0) * 256 - .5, (mx(LO) * n - x0) * 256 - .5], order=1, mode="nearest")
    S = 4; px = lambda p: np.stack([(np.asarray(p)[:, 1] - SOUTH) / DLAT * K * S, (EAST - np.asarray(p)[:, 0]) / DLON * K * S], -1); land = np.zeros((H * S, W * S), np.uint8)
    def fill(sh, v):
        for s in sh.iterShapes():
            b = s.bbox
            if b[2] < EAST - NJ * DLON - 1 or b[0] > EAST + 1 or b[3] < SOUTH - 1 or b[1] > SOUTH + NI * DLAT + 1: continue
            parts = list(s.parts) + [len(s.points)]; cv2.fillPoly(land, [np.round(px(s.points[a:b2]) * 16).astype(np.int32) for a, b2 in zip(parts, parts[1:])], v, shift=4)
    fill(shapes("ne_10m_land"), 255); lakes = shapes("ne_10m_lakes")
    class Big:                                        # only waters that can be seen on a board of this size
        def iterShapes(self): return (r.shape for r in lakes.iterShapeRecords() if (r.record["scalerank"] or 9) <= 2)
    fill(Big(), 0); land = cv2.resize(land, (W, H), interpolation=cv2.INTER_AREA)
    h = np.where(land > 127, np.maximum(h, 4), np.minimum(h, -4)); h.astype(np.float32).tofile(OUT / "heights.f32"); land.tofile(OUT / "land.u8")
    share = np.array([[land[j * K:(j + 1) * K, i * K:(i + 1) * K].mean() for i in range(NI)] for j in range(NJ)]); inside = np.zeros((NJ, NI), np.uint8)
    cv2.fillPoly(inside, [np.round(np.stack([(np.array(EMPIRE)[:, 1] - SOUTH) / DLAT - .5, (EAST - np.array(EMPIRE)[:, 0]) / DLON - .5], -1) * 16).astype(np.int32)], 1, shift=4); inside &= share > 90
    q = np.argwhere(inside).astype(float); rng = np.random.default_rng(5); c, lab = kmeans2(q, q[rng.choice(len(q), 127, replace=False)], iter=60, minit="matrix", seed=7); used = [k for k in range(127) if (lab == k).any()]; assert len(used) == 127, len(used)
    order = {k: r + 1 for r, k in enumerate(sorted(range(127), key=lambda k: c[k][0] * 1.0 + c[k][1] * .15))}; prov = np.zeros((NJ, NI), np.uint8)
    for (j, i), k in zip(q.astype(int), lab): prov[j, i] = order[k]
    np.stack([prov, share.astype(np.uint8)], -1).tofile(OUT / "blocks.u8"); print("land blocks", int((share > 127).sum()), "| empire blocks", int(inside.sum()), "| heights", float(h.min()), float(h.max()))
    sh = np.gradient(h); view = np.where(land > 127, np.clip(150 + sh[1] * .10 - sh[0] * .10 + h * .012, 60, 255), 40).astype(np.uint8); v = cv2.cvtColor(view, cv2.COLOR_GRAY2BGR); up = cv2.resize(prov, (W, H), interpolation=cv2.INTER_NEAREST); v[up > 0] = (v[up > 0] * .75 + np.array([40, 120, 60])).clip(0, 255); edge = cv2.dilate((cv2.Laplacian(up.astype(np.float32), cv2.CV_32F) != 0).astype(np.uint8), None); v[edge > 0] = (60, 200, 240); cv2.imwrite(str(CACHE / "view.png"), cv2.rotate(v, cv2.ROTATE_90_COUNTERCLOCKWISE)[:, ::1])

main()
