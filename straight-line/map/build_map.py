"""The real Earth for the picture engine: heights and sea floor (NOAA ETOPO 2022, 60 arc-seconds; Terrain Tiles for the coasts near the camera), land colours (NASA Blue Marble, GIBS).

    python3 map/build_map.py CACHE OUT

OUT/earth.bin        the whole Earth, 8192 x 4096: height in metres (int16), colour (3 bytes); west to east from 180 W, north to south
OUT/near-NAME.bin    the coasts that the boat passes, laid out along the line: s degrees sailed since Pakistan, t degrees to the right of it
OUT/map.json         sizes; and the test that the line touches no land
"""
import io, json, math, os, pathlib, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import h5py, numpy as np
from PIL import Image
from scipy import ndimage as nd

CACHE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); CACHE.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
ETOPO = "https://www.ngdc.noaa.gov/thredds/fileServer/global/ETOPO2022/60s/60s_surface_elev_netcdf/ETOPO_2022_v1_60s_N90W180_surface.nc"
BLUE = "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/BlueMarble_NextGeneration/default/500m/{z}/{y}/{x}.jpeg"        # 512 pixels a tile; level z: 0.5625 / 2**z degrees a pixel
TERRA = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
PARTS = {"karachi": (-5, 7, 5), "channel": (36, 62, 8), "drake": (124, 148, 7), "russia": (278, 298, 6)}        # from s, to s, how far to both sides (degrees)
STEP = 1 / 100


def get(url, name):
    f = CACHE / name
    if f.exists() and f.stat().st_size > 0: return f
    for k in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "map-builder"}), timeout=600) as r: data = r.read()
            t = f.with_suffix(".part"); t.write_bytes(data); t.replace(f); return f
        except Exception as e:
            if k == 5: raise SystemExit(f"cannot fetch {url}: {e}")
            time.sleep(2 + 3 * k)


def whole(url, name, size, piece=16 << 20):
    """A big file in pieces: the server ends long answers too early."""
    f = CACHE / name
    if f.exists() and f.stat().st_size == size: return f
    def part(i):
        a, b = i * piece, min(size, (i + 1) * piece) - 1; q = CACHE / f"{name}.{i:03d}"
        if q.exists() and q.stat().st_size == b - a + 1: return q
        for k in range(8):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "map-builder", "Range": f"bytes={a}-{b}"}), timeout=120) as r: data = r.read()
                if len(data) == b - a + 1: q.write_bytes(data); return q
            except Exception: pass
            time.sleep(2 + 3 * k)
        raise SystemExit(f"cannot fetch piece {i} of {url}")
    with ThreadPoolExecutor(8) as p: parts = list(p.map(part, range((size + piece - 1) // piece)))
    with open(f, "wb") as o:
        for q in parts: o.write(q.read_bytes()); q.unlink()
    return f


def many(jobs):
    with ThreadPoolExecutor(24) as p: return list(p.map(lambda j: get(*j), jobs))


# ---- the line ----
def vec(la, lo): la, lo = np.radians(la), np.radians(lo); return np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], -1)
A, B = vec(25 + 17 / 60, 66 + 40 / 60), vec(58 + 37 / 60, 162 + 14 / 60)                      # Sonmiani, Pakistan; Karaginsky District, Kamchatka (Chabukswar and Mukherjee 2018)
N = np.cross(A, B); N /= np.linalg.norm(N); W = np.cross(-N, A); LONG = 360 - math.degrees(math.acos(A @ B))        # N: to the right of the boat; W: the way it leaves


def along(s, t):
    """Degrees sailed and degrees to the right of the line -> latitude, longitude."""
    s, t = np.radians(s), np.radians(t); p = (A * np.cos(s)[..., None] + W * np.sin(s)[..., None]) * np.cos(t)[..., None] + N * np.sin(t)[..., None]
    return np.degrees(np.arcsin(np.clip(p[..., 2], -1, 1))), np.degrees(np.arctan2(p[..., 1], p[..., 0]))


# ---- heights of the whole Earth ----
with h5py.File(whole(ETOPO, "etopo60.nc", 478290125)) as f:
    H = np.asarray(f["z"], np.float32); lat = np.asarray(f["lat"])
if lat[0] < lat[-1]: H = H[::-1]
print("ETOPO", H.shape, float(H.min()), float(H.max()), flush=True)
low = H < 0; lab, n = nd.label(low); sea = lab == np.bincount(lab[low]).argmax()                # only what hangs together with the ocean is sea; low land stays land
for r in range(H.shape[0]):                                                                  # the map's left and right edges are neighbours
    pass
other = np.unique(lab[:, 0][(lab[:, 0] > 0) & sea[:, -1]]); sea |= np.isin(lab, other)
H = np.where(sea, np.minimum(H, -3), np.maximum(H, 2)).astype(np.float32)


def sample(a, la, lo, px):
    """Bilinear, from a map of the whole Earth with px points a degree."""
    y = (90 - la) * px - .5; x = ((lo + 180) % 360) * px - .5
    return nd.map_coordinates(a, [np.clip(y, 0, a.shape[0] - 1), x], order=1, mode="grid-wrap")


s = np.arange(0, LONG, .01); la, lo = along(s, np.zeros_like(s)); h = sample(H, la, lo, 60); touch = s[(h > 0) & (s > .15) & (s < LONG - .15)]
print(f"the line: {LONG:.2f} degrees, {LONG * 40030.2 / 360:.0f} km; highest point under the keel {h[(s > .15) & (s < LONG - .15)].max():.0f} m; land touched at {len(touch)} of {len(s)} points", flush=True)

# ---- colours of the whole Earth ----
z = 5; nx, ny = 40, 20; tiles = many([(BLUE.format(z=z, y=y, x=x), f"blue-{z}-{y}-{x}.jpg") for y in range(ny) for x in range(nx)])
big = np.zeros((ny * 512, nx * 512, 3), np.uint8)
for i, f in enumerate(tiles): y, x = divmod(i, nx); big[y * 512:(y + 1) * 512, x * 512:(x + 1) * 512] = np.asarray(Image.open(f).convert("RGB"))
big = big[:10240, :20480]; print("Blue Marble", big.shape, flush=True)

w, hgt = 8192, 4096
small = np.asarray(Image.fromarray(nd.zoom(H, 1, order=0)).resize((w, hgt), Image.BOX), np.float32)
wet = np.asarray(Image.fromarray(sea.astype(np.float32)).resize((w, hgt), Image.BOX)) > .5
small = np.where(wet, np.minimum(small, -3), np.maximum(small, 2)); col = np.asarray(Image.fromarray(big).resize((w, hgt), Image.LANCZOS))
with open(OUT / "earth.bin", "wb") as f: np.array([w, hgt], np.uint32).tofile(f); np.clip(np.round(small), -12000, 9000).astype(np.int16).tofile(f); col.tofile(f)
info = {"line": LONG, "touch": int(len(touch)), "parts": {}}

# ---- the coasts near the camera, in full detail ----
for name, (s0, s1, half) in PARTS.items():
    S, T = np.arange(s0, s1 + 1e-9, STEP), np.arange(-half, half + 1e-9, STEP); ss, tt = np.meshgrid(S, T); la, lo = along(ss, tt)
    zz = 8; n = 2 ** zz; X = ((lo + 180) / 360 * n); Y = (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n
    need = sorted({(int(a), int(b)) for a, b in zip(np.floor(X[::20, ::20]).ravel(), np.floor(Y[::20, ::20]).ravel())}); need = sorted({((a + i) % n, b + j) for a, b in need for i in (-1, 0, 1) for j in (-1, 0, 1)})
    files = many([(TERRA.format(z=zz, x=a, y=b), f"terra-{zz}-{a}-{b}.png") for a, b in need]); xs, ys = [a for a, _ in need], [b for _, b in need]
    wrap = max(xs) - min(xs) > n // 2; f_ = (lambda a: (a + n // 2) % n) if wrap else (lambda a: a); x0, y0 = min(map(f_, xs)), min(ys); M = np.full(((max(ys) - y0 + 1) * 256, (max(map(f_, xs)) - x0 + 1) * 256), np.nan, np.float32)
    for (a, b), f in zip(need, files): t = np.asarray(Image.open(f).convert("RGB"), np.float32); M[(b - y0) * 256:(b - y0 + 1) * 256, (f_(a) - x0) * 256:(f_(a) - x0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
    px = (((X + n / 2) % n if wrap else X) - x0) * 256 - .5; py = (Y - y0) * 256 - .5; fine = nd.map_coordinates(np.nan_to_num(M, nan=-9999), [py, px], order=1); wide = sample(H, la, lo, 60); wetf = sample(sea.astype(np.float32), la, lo, 60)
    fine = np.where(fine < -9000, wide, fine); g = np.where(wetf > .5, np.minimum(np.where(fine < -30, wide, np.minimum(fine, wide * .5)), -4), np.where(fine > 1, fine, np.maximum(wide, 3)))
    g = np.where((wetf > .5) & (fine > 12) & (wetf < .98), fine, g)                              # small land that the coarse map does not know
    zc = 7; q = .5625 / 2 ** zc; cx, cy = (lo + 180) / q / 512, (90 - la) / q / 512; need = sorted({(int(a), int(b)) for a, b in zip(np.floor(cx[::16, ::16]).ravel(), np.floor(cy[::16, ::16]).ravel())}); mx = 160; need = sorted({((a + i) % mx, min(79, max(0, b + j))) for a, b in need for i in (-1, 0, 1) for j in (-1, 0, 1)})
    files = many([(BLUE.format(z=zc, y=b, x=a), f"blue-{zc}-{b}-{a}.jpg") for a, b in need]); have = {k: np.asarray(Image.open(f).convert("RGB")) for k, f in zip(need, files)}
    ix, iy = (np.floor(cx * 512).astype(int)) % (mx * 512), np.clip(np.floor(cy * 512).astype(int), 0, 80 * 512 - 1); c = np.zeros(ss.shape + (3,), np.uint8); keys = (iy // 512) * 1000 + ix // 512
    for k in np.unique(keys): m = keys == k; c[m] = have[(int(k % 1000), int(k // 1000))][iy[m] % 512, ix[m] % 512]
    c = nd.uniform_filter(c.astype(np.float32), (2, 2, 1)).round().astype(np.uint8)
    with open(OUT / f"near-{name}.bin", "wb") as f: np.array([len(S), len(T)], np.uint32).tofile(f); np.array([s0, -half, STEP], np.float32).tofile(f); np.clip(np.round(g), -12000, 9000).astype(np.int16).tofile(f); c.tofile(f)
    info["parts"][name] = [len(S), len(T)]; print(name, ss.shape, "heights", float(g.min()), float(g.max()), "land", round(float((g > 0).mean()), 3), flush=True)
(OUT / "map.json").write_text(json.dumps(info)); print("map ready", info)
