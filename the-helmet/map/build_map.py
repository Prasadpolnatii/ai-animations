"""The real land of the film, from the open Terrain Tiles on AWS (SRTM, ETOPO1 and others), as plain grids of heights in metres.

    python map/build_map.py        # -> assets/map/{persia,aegean,sardis}.bin   (int32 w, h; float32 west, north, step east, step south; float32 heights)

persia: from Greece to Persia, the war of Croesus (one point every 1.2 km); aegean: the seven cities of Revelation 1:11 (150 m); sardis: the hill itself,
the mountains behind it and the plain before it (12 m).
"""
import concurrent.futures as cf
import io
import math
import pathlib
import struct
import time
import urllib.request

import numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "map"
URL = "https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png"
AREAS = {"persia": (7, 18.0, 60.0, 19.0, 50.0), "aegean": (10, 25.2, 30.4, 36.6, 40.0), "sardis": (13, 27.90, 28.20, 38.33, 38.62)}


def tile(z, x, y):
    for wait in (0, 1, 3, 8):
        time.sleep(wait)
        try:
            raw = urllib.request.urlopen(urllib.request.Request(URL.format(z=z, x=x, y=y), headers={"User-Agent": "map-builder/1.0"}), timeout=40).read()
            a = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB")).astype(np.float32)
            return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        except Exception as e:                                       # noqa: BLE001, the next try may work
            last = e
    raise SystemExit(f"tile {z}/{x}/{y}: {last}")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (z, w, e, s, n) in AREAS.items():
        N = 2**z
        X = lambda lon: (lon + 180) / 360 * N
        Y = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N
        x0, x1, y0, y1 = int(X(w)), int(X(e)), int(Y(n)), int(Y(s))
        jobs = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
        big = np.empty(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
        with cf.ThreadPoolExecutor(16) as pool:
            for (x, y), a in zip(jobs, pool.map(lambda q: tile(z, *q), jobs)):
                big[(y - y0) * 256 : (y - y0 + 1) * 256, (x - x0) * 256 : (x - x0 + 1) * 256] = a
        step = 360 / N / 256                                           # even steps in longitude and latitude, read out of the Mercator tiles
        lon, lat = np.arange(w, e, step), np.arange(n, s, -step * math.cos(math.radians((s + n) / 2)))
        px = (lon + 180) / 360 * N * 256 - x0 * 256 - 0.5
        py = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * N * 256 - y0 * 256 - 0.5
        ix, iy = np.clip(px.astype(int), 0, big.shape[1] - 2), np.clip(py.astype(int), 0, big.shape[0] - 2)
        fx, fy = (px - ix)[None, :], (py - iy)[:, None]
        g = (big[np.ix_(iy, ix)] * (1 - fx) + big[np.ix_(iy, ix + 1)] * fx) * (1 - fy) + (big[np.ix_(iy + 1, ix)] * (1 - fx) + big[np.ix_(iy + 1, ix + 1)] * fx) * fy
        with open(OUT / f"{name}.bin", "wb") as f:
            f.write(struct.pack("<iiffff", g.shape[1], g.shape[0], w, n, step, step * math.cos(math.radians((s + n) / 2))))
            f.write(g.astype("<f4").tobytes())
        print(f"{name}: {g.shape[1]} x {g.shape[0]} heights, {g.min():.0f} to {g.max():.0f} m, {len(jobs)} tiles")


if __name__ == "__main__":
    main()
