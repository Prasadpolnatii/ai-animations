"""The real map of the film: land, heights, sea floor, and a real storm, all as plain grids of latitude and longitude.

    python map/build_map.py CACHE_DIR assets/geo [clear storm region wide crete malta tunisia dougga floor ...]

Sources
  storm    NOAA-20 / VIIRS, 28 September 2018: true colour, and the temperature of the cloud tops (colder is higher). NASA Worldview Snapshots (public domain)
  clear    the same satellite on twelve days with little cloud, the clear moment of every spot. NASA Worldview Snapshots
  close-up Sentinel-2 cloudless 2016, https://s2maps.eu by EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016)
  heights  Terrain Tiles (SRTM and others), https://registry.opendata.aws/terrain-tiles/
  floor    EMODnet Bathymetry Consortium, CC BY 4.0
"""
import concurrent.futures as cf, glob, math, os, pathlib, subprocess, sys, xml.etree.ElementTree as ET
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, median_filter

CACHE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); WANT = set(sys.argv[3:]); OUT.mkdir(parents=True, exist_ok=True); Image.MAX_IMAGE_PIXELS = None
URL = {"s2": "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg", "dem": "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"}
#        west   east   south  north   step in degrees: colour, heights; zoom: colour, heights
AREAS = {"region": (8, 30, 29, 42, .0022, .0066, None, 8), "wide": (-14, 50, 18, 54, .01, .02, None, 6), "crete": (22.8, 26.6, 34.3, 35.9, .0008, .0012, 11, 11),
         "malta": (14.0, 14.75, 35.72, 36.15, .0001, .00025, 14, 13), "tunisia": (8.6, 11.6, 35.8, 37.4, .0006, .0012, 11, 10), "dougga": (9.10, 9.34, 36.33, 36.51, .0001, .0002, 14, 13)}
want = lambda k: not WANT or k in WANT


def tiles(kind, z, lon, lat):
    """Web-mercator tiles, read at the wanted latitudes and longitudes."""
    n = 2 ** z; X = (lon + 180) / 360 * n * 256; s = np.sin(np.radians(lat)); Y = (0.5 - np.log((1 + s) / (1 - s)) / (4 * math.pi)) * n * 256
    x0, x1, y0, y1 = int(X.min() // 256), int(X.max() // 256), int(Y.min() // 256), int(Y.max() // 256); d = CACHE / "tiles" / kind; d.mkdir(parents=True, exist_ok=True); ext = "jpg" if kind == "s2" else "png"
    todo = [(URL[kind].format(z=z, x=x, y=y), d / f"{z}_{x}_{y}.{ext}") for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]; miss = [(u, f) for u, f in todo if not (f.exists() and f.stat().st_size > 80)]
    def run(ch):
        if ch: subprocess.run(["curl", "-s", "-f", "--retry", "5", "--retry-all-errors", "-m", "900", "-K", "-"], input="".join(f'url = "{u}"\noutput = "{f}"\n' for u, f in ch).encode())
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(run, [miss[i::8] for i in range(8)]))
    def one(x, y):
        f = d / f"{z}_{x}_{y}.{ext}"
        if not f.exists(): return np.zeros((256, 256, 3), np.uint8) if kind == "s2" else np.zeros((256, 256), np.float32)
        a = np.asarray(Image.open(f).convert("RGB"))
        if kind == "s2": return a
        a = a.astype(np.float32); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    m = np.concatenate([np.concatenate([one(x, y) for x in range(x0, x1 + 1)], 1) for y in range(y0, y1 + 1)], 0); print(kind, z, m.shape, len(miss), "new tiles", flush=True)
    mx, my = (X - x0 * 256 - .5).astype("f"), (Y - y0 * 256 - .5).astype("f"); parts = []
    for a in range(0, len(my), 1500): xx, yy = np.meshgrid(mx, my[a:a + 1500]); parts.append(cv2.remap(m, xx, yy, cv2.INTER_AREA if False else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))
    return np.concatenate(parts, 0)


def grid(w, e, s, n, step): return w + (np.arange(round((e - w) / step)) + .5) * step, n - (np.arange(round((n - s) / step)) + .5) * step
def save(name, a, q=93): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT / name, quality=q, subsampling=0) if name.endswith("jpg") else Image.fromarray(a).save(OUT / name); print(name, a.shape, f"{(OUT / name).stat().st_size / 1e6:.1f} MB", flush=True)
def heights(name, e): (OUT / f"{name}.hgt").write_bytes(np.array(e.shape[::-1], np.uint32).tobytes() + np.round(np.clip(e, -6000, 9000) * 4).clip(-32767, 32767).astype(np.int16).tobytes() if abs(e).max() < 8100 else b""); print(name, "heights", e.shape, float(e.min()), float(e.max()), flush=True)


def snap(folder, day=""):
    """The twelve pieces of a NASA picture of the region, laid together."""
    rows = []
    for j in (2, 1, 0): rows.append(np.concatenate([np.asarray(Image.open(CACHE / folder / f"{day}{i}_{j}.{'png' if folder == 'ir' else 'jpg'}").convert("RGB")) for i in range(4)], 1))
    return np.concatenate(rows, 0)


def clear_of(stack):
    """The clear moment of every spot: among the darker looks at it, but not the very darkest (shadows)."""
    out = np.zeros(stack[0].shape, np.uint8)
    for a in range(0, out.shape[0], 400):
        s = np.stack([x[a:a + 400] for x in stack]).astype(np.float32); l = s.mean(-1) + 60 * (s.max(-1) < 8); k = np.argsort(l, 0); pick = np.take_along_axis(s, k[1:4][..., None], 0); out[a:a + 400] = np.median(pick, 0)
    return out


def matte(storm, clear):
    """How much of what the satellite saw was cloud: white over the clear picture of the same spot."""
    s, c = storm.astype(np.float32) / 255, gaussian_filter(clear.astype(np.float32) / 255, (2, 2, 0)); w = 1.0; a = (s - c) / np.maximum(w - c, .12); k = np.maximum(w - c, .12); a = (a * k).sum(-1) / k.sum(-1); grey = 1 - np.clip((s.max(-1) - s.min(-1) - .10) / .22, 0, 1); return np.clip((a - .03) / .95, 0, 1) * (.25 + .75 * grey)


def main():
    if want("clear"):
        days = sorted({p.name[:10] for p in (CACHE / "days").glob("*.jpg")}); print(len(days), "days")
        save("region-col.jpg", clear_of([snap("days", d + "_") for d in days]), 92); save("wide-col.jpg", clear_of([np.asarray(Image.open(p).convert("RGB")) for p in sorted((CACHE / "dwide").glob("*.jpg"))]), 92)
    if want("storm"):
        cm = [(tuple(map(int, e.get("rgb").split(","))), e.get("value", "").strip("[]()").split(",")) for e in ET.parse(CACHE / "ir.xml").getroot().iter("ColorMapEntry") if e.get("value") and e.get("transparent") != "true"]
        rgb = np.array([c for c, _ in cm], np.float32); K = np.array([np.mean([float(v) for v in x if v not in ("-INF", "+INF", "INF")]) for _, x in cm], np.float32); print("temperatures", K.min(), K.max(), len(K))
        lut = np.zeros((32, 32, 32), np.float32); q = np.stack(np.meshgrid(*[np.arange(32) * 8 + 4] * 3, indexing="ij"), -1).reshape(-1, 3)
        for a in range(0, len(q), 4096): lut.reshape(-1)[a:a + 4096] = K[((q[a:a + 4096, None] - rgb[None]) ** 2).sum(-1).argmin(1)]
        for name, storm, ir, clear in (("region", snap("full", "s_"), snap("ir"), "region-col.jpg"), ("wide", np.asarray(Image.open(CACHE / "full/wide.jpg").convert("RGB")), np.asarray(Image.open(CACHE / "ir/wide.png").convert("RGB")), "wide-col.jpg")):
            t = lut[ir[..., 0] >> 3, ir[..., 1] >> 3, ir[..., 2] >> 3]; t = cv2.resize(t, storm.shape[1::-1], interpolation=cv2.INTER_LINEAR); t = median_filter(t, 5); a = matte(storm, np.asarray(Image.open(OUT / clear)))
            h = np.clip((294 - gaussian_filter(t, 1.5)) / 6.7, 0, 13)                  # kilometres: the air gets 6 to 7 degrees colder with every kilometre
            save(f"{name}-cloud.jpg", np.stack([a * 255, h / 13 * 255, storm.astype(np.float32).mean(-1)], -1), 93)          # how thick, how high, how bright
    for name, (w, e, s, n, sc, sh, zc, zh) in AREAS.items():
        if not want(name): continue
        if zc: save(f"{name}-col.jpg", tiles("s2", zc, *grid(w, e, s, n, sc)), 93)
        heights(name, tiles("dem", zh, *grid(w, e, s, n, sh)))
    if want("floor"):
        f = CACHE / "floor.tif"
        if not f.exists(): subprocess.run(["curl", "-sS", "-f", "-m", "120", "-o", str(f), "https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&CoverageId=emodnet__mean&format=image/tiff&subset=Lat(35.72,36.15)&subset=Long(14.0,14.75)"], check=True)
        a = np.array(Image.open(f)); a = np.where(np.isfinite(a), a, 0); heights("floor", a)


if __name__ == "__main__": main()
