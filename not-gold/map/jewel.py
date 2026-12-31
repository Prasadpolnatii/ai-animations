"""The land between Karnak and Megiddo as a pharaoh's jewel: every contour line is a gold wire, between the wires lie stones.

    python3 map/jewel.py CACHE_DIR      # -> assets/jewel/{wide,near}.png (distance to the next wire, kind of stone, number of the cell), {wide,near}-h.png (16-bit heights), {wide,near}.json

Heights: Terrain Tiles (SRTM and others), https://registry.opendata.aws/terrain-tiles/ . Coasts, lakes, rivers: Natural Earth 1:10m (public domain).
One unit of the map is 100 km; x east, z south, the middle at 32.9 E, 29.4 N. The canal of Suez and the lake behind the dam did not exist yet and are left out.
"""
import concurrent.futures as cf, io, json, math, os, pathlib, subprocess, sys, zipfile
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur
from skimage.measure import find_contours

CACHE = pathlib.Path(sys.argv[1]); CACHE.mkdir(parents=True, exist_ok=True); OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "jewel"; OUT.mkdir(parents=True, exist_ok=True)
DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"; NE = "https://naturalearth.s3.amazonaws.com/10m_physical/{}.zip"
LON0, LAT0 = 32.9, 29.4; KX, KY = 111.32 * math.cos(math.radians(LAT0)), 110.9                          # kilometres in a degree
to = lambda lon, lat: ((np.asarray(lon, float) - LON0) * KX, (LAT0 - np.asarray(lat, float)) * KY)       # kilometres east and south of the middle
my = lambda lat: 0.5 - np.log((1 + np.sin(np.radians(lat))) / (1 - np.sin(np.radians(lat)))) / (4 * math.pi)


def heights(z, lon, lat):
    n = 2 ** z * 256; px, py = (lon + 180) / 360 * n, my(lat) * n; x0, x1, y0, y1 = int(px.min() // 256), int(px.max() // 256), int(py.min() // 256), int(py.max() // 256); (CACHE / "dem").mkdir(exist_ok=True)
    todo = [(DEM.format(z=z, x=x, y=y), CACHE / "dem" / f"{z}_{x}_{y}.png") for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]; todo = [q for q in todo if not (q[1].exists() and q[1].stat().st_size > 80)]
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "600", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(run, [todo[i::8] for i in range(8)]))
    def tile(x, y): a = np.asarray(Image.open(CACHE / "dem" / f"{z}_{x}_{y}.png").convert("RGB")).astype("f"); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    m = np.concatenate([np.concatenate([tile(x, y) for x in range(x0, x1 + 1)], 1) for y in range(y0, y1 + 1)], 0); return cv2.remap(m, (px - x0 * 256 - .5).astype("f"), (py - y0 * 256 - .5).astype("f"), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def shapes(name):
    import shapefile
    f = CACHE / f"{name}.zip"
    if not (f.exists() and f.stat().st_size > 1000): subprocess.run(["curl", "-s", "-f", "-L", "--retry", "5", "-m", "600", "-o", str(f), NE.format(name)], check=True)
    z = zipfile.ZipFile(f); r = shapefile.Reader(shp=io.BytesIO(z.read(name + ".shp")), dbf=io.BytesIO(z.read(name + ".dbf")), shx=io.BytesIO(z.read(name + ".shx")), encoding="utf8", encodingErrors="replace")
    for q in r.iterShapeRecords():
        p = q.shape.points; cut = list(q.shape.parts) + [len(p)]
        for a, b in zip(cut, cut[1:]): yield np.array(p[a:b], float), q.record.as_dict()


LEVELS = [55, 140, 240, 350, 480, 630, 800, 1000, 1250, 1600, 2050]                                       # metres above the sea: here runs a gold wire
WAVES = [9, 22, 40, 64, 95, 134, 180]                                                                    # kilometres from the coast: wires in the sea
WIRE = .95                                                                                               # how wide a wire is, km


def layer(name, box, step, zoom):
    x0, y0, x1, y1 = box; W, H = round((x1 - x0) / step) + 1, round((y1 - y0) / step) + 1; X, Y = np.meshgrid(x0 + np.arange(W) * step, y0 + np.arange(H) * step); lon, lat = LON0 + X / KX, LAT0 - Y / KY
    raw = heights(zoom, lon, lat); pt = lambda p: np.stack([(to(p[:, 0], p[:, 1])[0] - x0) / step, (to(p[:, 0], p[:, 1])[1] - y0) / step], 1); fix = lambda q: np.round(q * 16).astype(np.int32); near = lambda q, m=60: q[:, 0].max() > -m and q[:, 0].min() < W + m and q[:, 1].max() > -m and q[:, 1].min() < H + m
    land = np.zeros((H, W), np.uint8); lake = np.zeros_like(land); river = np.zeros_like(land)
    cv2.fillPoly(land, [fix(q) for q in (pt(p) for p, _ in shapes("ne_10m_land")) if near(q)], 1, shift=4)
    for p, a in shapes("ne_10m_lakes"):
        q = pt(p)
        if near(q) and (a.get("name") or "") not in ("Lake Nasser",): cv2.fillPoly(lake, [fix(q)], 1, shift=4)
    for p, a in shapes("ne_10m_rivers_lake_centerlines"):
        q = pt(p); n = (a.get("name") or "") + "|" + (a.get("name_en") or "") + "|" + (a.get("featurecla") or "")
        if near(q) and "Canal" not in n and any(k in n for k in ("Nile", "Jordan", "Damietta", "Rosetta", "Rashid", "Dumyat", "Yarm", "Rasheed", "Dumyāţ")): cv2.polylines(river, [fix(q)], False, 1, 1, cv2.LINE_8, 4)
    S = lambda km: km / step; coast = (edt(land) - edt(1 - land)) * step; coast = blur(coast.astype("f"), S(1.1)); lk = blur(((edt(lake) - edt(1 - lake)) * step).astype("f"), S(.5)) if lake.any() else np.full((H, W), -1e3, "f"); rv = blur((edt(1 - river) * step).astype("f"), S(.35)); wide = np.where(lat > 30.05, 1.0, 1.35) * np.where(lon > 34.5, .62, 1)     # half the width of the river as it is laid in stone
    h = blur(raw, S(4.6)); h = np.where(coast > 0, np.maximum(h, -430), 0); sea = coast < 0; water = (lk > 0) | (rv < wide)
    delta = np.zeros_like(land); D = np.array([(31.23, 30.02), (30.75, 30.45), (30.35, 30.75), (29.95, 31.10), (30.0, 31.6), (32.4, 31.6), (32.28, 31.0), (32.02, 30.62), (31.6, 30.3)]); cv2.fillPoly(delta, [fix(pt(D))], 1, shift=4)
    fay = np.hypot(X - to(30.62, 29.33)[0], (Y - to(30.62, 29.33)[1]) * 1.25) - 27; valley = np.where((lon < 34) & (lat < 30.4), rv - np.where(lat > 27, 8.5, 6.0) - 2.2 * np.sin(lat * 9), 1e3); green = np.minimum(np.minimum(valley, fay), -(edt(delta) - edt(1 - delta)) * step); green = np.maximum(blur(green.astype("f"), S(1.2)), .4 - coast)          # negative: watered land, as far as the coast
    # ---- the wires: long ones along the land, short ones that run straight uphill from one to the next ----
    SS = 2; lines = np.zeros((H * SS, W * SS), np.uint8); draw = lambda q: cv2.polylines(lines, [np.round((q[:, ::-1] * SS + (SS - 1) / 2) * 16).astype(np.int32)], False, 1, 2, cv2.LINE_8, 4); look = lambda f, q: cv2.remap(f, q[:, 1:2].astype("f"), q[:, 0:1].astype("f"), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[:, 0]
    def band(field, level, inside, long_, least=45, far=70):
        """A wire along field = level, and from it spokes up the slope, one every `long_` km, as long as they are `inside`."""
        field = field.astype("f"); gy, gx = np.gradient(blur(field, S(1.2))); ok = inside.astype("f"); seeds = []
        for c in find_contours(field, level):
            d = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))] * step
            if d[-1] < least: continue
            draw(c); n = max(1, round(d[-1] / long_)); k = np.searchsorted(d, (np.arange(n) + .5) * d[-1] / n).clip(0, len(c) - 1); seeds.append(c[k])
        if not seeds: return
        q = np.concatenate(seeds); path = [q.copy()]; live = np.ones(len(q), bool); last = np.zeros_like(q); st = S(.55); trail = [[] for _ in q]
        for i in range(int(far / .55)):
            g = np.stack([look(gy, q), look(gx, q)], 1); g /= np.maximum(np.hypot(g[:, 0], g[:, 1]), 1e-9)[:, None]
            if i: live &= (g * last).sum(1) > .25
            last = g; q = q + g * st * live[:, None]
            if i > 1: live &= look(ok, q) > .5
            path.append(q.copy())
            if not live.any(): break
        path = np.stack(path, 1); go = np.abs(np.diff(path, axis=1)).sum(2) > 1e-6
        for k in range(len(q)):
            m = int(go[k].sum()) + 1
            if m > S(2.2) / st: draw(path[k][:m])
    dry = ~sea & ~water & (green > 0)
    for i, l in enumerate(WAVES): up = WAVES[i + 1] if i + 1 < len(WAVES) else 260; band(-coast, l, sea & (-coast > l - 1) & (-coast < up), 27 + 6 * i)
    band(-coast, .001, sea & (-coast < WAVES[0]), 21, 60); band(coast, .001, dry & (h < LEVELS[0]) & (coast < 34), 17, 60)
    for i, l in enumerate(LEVELS): up = LEVELS[i + 1] if i + 1 < len(LEVELS) else 1e9; band(np.where(sea, -50, h), l, dry & (h > l - 4) & (h < up), 16 if i < 8 else 12)
    for l in (-60, -200, -330): band(np.where(lon > 35, -h, 0), -l, dry & (h < l + 4) & (lon > 35), 13, 30)
    band(-green, .001, ~sea & ~water & (green < 0) & (green > -13), 10.5, 30); band(-green, 13, ~sea & ~water & (green < -13) & (green > -26), 13, 30); band(-green, 26, ~sea & ~water & (green < -26), 15, 30)
    lines[cv2.resize(((lk > .1) | (rv < wide - .1)).astype(np.uint8), (W * SS, H * SS), interpolation=cv2.INTER_NEAREST) > 0] = 0
    for c in find_contours(lk, 0): draw(c)
    for c in find_contours(np.where(lk > 0, 99, rv) - wide, 0): draw(c)
    fence = lines > 0; n, lab = cv2.connectedComponents((~fence).astype(np.uint8), connectivity=4); d2 = cv2.distanceTransform((~fence).astype(np.uint8), cv2.DIST_L2, 5) * step / SS; d = cv2.resize(blur(d2, .9), (W, H), interpolation=cv2.INTER_AREA)
    lab = cv2.resize(lab.astype("f"), (W, H), interpolation=cv2.INTER_NEAREST).astype(np.int32); judah = (lon > 34.15) & (lon < 35.75) & (lat > 31.15) & (lat < 33.4)
    kind = np.where(sea, 0, np.where(water, 1, np.where(green < 0, 2, np.where(judah & (h > -40), 3, np.where(h > 1150, 6, np.where(h > 480, 5, 4)))))).astype(np.int64); vote = np.bincount(lab.ravel() * 8 + kind.ravel(), minlength=n * 8).reshape(n, 8); most = vote.argmax(1); kind = np.where(lab > 0, most[lab], kind).astype(np.uint8); cell = (np.random.default_rng(5).integers(0, 251, n)[lab]).astype(np.uint8)        # a stone is of one kind
    q = np.dstack([cell, kind * 32]); nearest = edt(lab == 0, return_distances=False, return_indices=True); q = q[nearest[0], nearest[1]]; kind = q[..., 1] // 32; cell = q[..., 0]
    cv2.imwrite(str(OUT / f"{name}.png"), np.dstack([cell, kind * 32, np.clip(d / 4 * 255, 0, 255).astype(np.uint8)]), [cv2.IMWRITE_PNG_COMPRESSION, 9])                       # read as red: 0..4 km to the next wire, green: kind of stone * 32, blue: number of the cell
    top = np.where(sea, 0, np.where(lk > 0, np.minimum(blur(raw, S(1.1)), 0), blur(raw, S(1.5)))); top = np.where(sea, 0, top * np.clip(coast / 6, 0, 1)); k = max(1, round(.45 / step)); small = cv2.resize(top.astype("f"), (W // k, H // k), interpolation=cv2.INTER_AREA); cv2.imwrite(str(OUT / f"{name}-h.png"), np.clip((small + 500) / 3500 * 65535, 0, 65535).astype(np.uint16), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    show = np.zeros((H, W, 3), np.uint8); col = np.array([[150, 60, 20], [190, 110, 30], [150, 170, 40], [90, 140, 70], [150, 205, 235], [90, 170, 225], [120, 200, 240]], np.uint8); show = col[kind]; show = (show * (.8 + .25 * (cell[..., None] / 251))).clip(0, 255).astype(np.uint8); show[d < WIRE / 2] = (70, 200, 250); cv2.imwrite(str(CACHE / f"see-{name}.png"), show); print(name, (W, H), "land", round(float((~sea).mean()), 2), flush=True); return dict(x0=x0 / 100, z0=y0 / 100, x1=x1 / 100, z1=y1 / 100, w=W, h=H)


if __name__ == "__main__":
    b = lambda w, s, e, n: (float(to(w, n)[0]), float(to(w, n)[1]), float(to(e, s)[0]), float(to(e, s)[1])); meta = {}
    which = sys.argv[2:] or ["wide", "near"]
    if "wide" in which: (OUT / "wide.json").write_text(json.dumps(layer("wide", b(28.3, 24.6, 37.6, 33.9), .25, 8)) + "\n")
    if "near" in which: (OUT / "near.json").write_text(json.dumps(layer("near", b(34.0, 30.9, 36.05, 33.25), .09, 10)) + "\n")
