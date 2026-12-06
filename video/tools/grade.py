"""Grade the NASA Blue Marble mosaics and bake a matching engraved-parchment version of each.

Natural Earth 10m land/lakes (public domain) give an exact land/water mask, so the two looks can be
treated separately and the coastline stays crisp at any zoom:

* satellite: deep dark-teal ocean that keeps the bathymetry, a lighter shelf along the coast,
  local-contrast (CLAHE) + saturation + sharpening on land.
* parchment: warm sandy-tan land with relief shading, muted teal-blue sea, engraved coastline with
  concentric offshore ripple lines, major rivers inked in.

Usage: python grade.py <natural_earth_dir> <assets_dir> <public_dir> [names]
  names: optional comma list (e.g. "levant") to bake only those mosaics.
The "levant" mosaic (NASA Blue Marble NG, 240 px/degree, 28-38 E / 25-35 N) is a sharper layer for close
Holy Land shots; MapLayer feathers its edges over the region mosaic.
"""
import json
import sys

import cv2
import numpy as np
from shapely.geometry import box, shape

ne, src, dst = sys.argv[1:4]
ONLY = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None

IMAGES = {
    # name: (lon0, lon1, lat0, lat1); region first: it is pasted into the world so the two mosaics match at the seam
    "region": (-12, 52, 18, 48),
    "world": (-180, 180, -90, 90),
    "levant": (28, 38, 25, 35),
}
DONE = {}
# modern reservoirs: water in today's satellite imagery, but not on a Bible-era map
RESERVOIRS = {"Buhayrat al-Assad", "Ataturk Barajt", "Keban Baraji", "Buhayrat ath Tharthar", "Saksak Dagi", "Lake Nasser", "Lake Razazah"}


def feats(name):
    return [(f["properties"], shape(f["geometry"])) for f in json.load(open(f"{ne}/{name}.geojson"))["features"]]


LAND = feats("ne_10m_land")
LAKES = feats("ne_10m_lakes")
RIVERS = feats("ne_10m_rivers_lake_centerlines")


def raster(geoms, bounds, w, h, ss=2):
    """Anti-aliased coverage mask (0..1) of polygons on an equirectangular grid."""
    lon0, lon1, lat0, lat1 = bounds
    W, H = w * ss, h * ss
    m = np.zeros((H, W), np.uint8)
    win = box(lon0 - 1, lat0 - 1, lon1 + 1, lat1 + 1)

    def pts(ring):
        c = np.asarray(ring.coords)
        x = (c[:, 0] - lon0) / (lon1 - lon0) * W
        y = (lat1 - c[:, 1]) / (lat1 - lat0) * H
        return np.round(np.stack([x, y], 1) * 16).astype(np.int32)  # 4-bit sub-pixel precision

    for g in geoms:
        if not g.intersects(win):
            continue
        g = g.intersection(win)
        for p in getattr(g, "geoms", [g]):
            if p.geom_type != "Polygon":
                continue
            cv2.fillPoly(m, [pts(p.exterior)], 255, cv2.LINE_AA, shift=4)
            for r in p.interiors:
                cv2.fillPoly(m, [pts(r)], 0, cv2.LINE_AA, shift=4)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def lerp(a, b, t):
    return a + (b - a) * t[..., None]


def rgb(*c):
    return np.array(c[::-1], np.float32) / 255  # → BGR


def paste(name, kind, im, bounds):
    """Region: remember it. World: blend the downsampled region in, feathered over ~2.5°, so the CSS seam
    between the two mosaics crosses identical colours."""
    if name == "region":
        DONE[kind] = im
        return im
    if name != "world":  # detail layers sit on top of the region mosaic; MapLayer feathers their edges
        return im
    rb = IMAGES["region"]
    h, w = im.shape[:2]
    ppd = w / 360
    x0, x1 = int(round((rb[0] + 180) * ppd)), int(round((rb[1] + 180) * ppd))
    y0, y1 = int(round((90 - rb[3]) * ppd)), int(round((90 - rb[2]) * ppd))
    small = cv2.resize(DONE[kind], (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
    yy, xx = np.mgrid[0 : y1 - y0, 0 : x1 - x0].astype(np.float32)
    edge = np.minimum.reduce([xx, x1 - x0 - 1 - xx, yy, y1 - y0 - 1 - yy]) / (2.5 * ppd)
    a = np.clip(edge, 0, 1)[..., None]
    out = im.copy()
    out[y0:y1, x0:x1] = small * a + im[y0:y1, x0:x1] * (1 - a)
    return out


for name, bounds in IMAGES.items():
    if ONLY and name not in ONLY:
        continue
    img = cv2.imread(f"{src}/{name}_src.jpg").astype(np.float32) / 255
    h, w = img.shape[:2]
    ppd = w / (bounds[1] - bounds[0])  # px per degree
    sc = ppd / 113.8  # 1.0 for the region mosaic
    land = raster([g for _, g in LAND], bounds, w, h)
    lakes_old = raster([g for p, g in LAKES if p.get("name") not in RESERVOIRS], bounds, w, h)
    sat_land = land  # lakes keep their natural satellite colour (reservoir outlines don't match the imagery exactly)
    old_land = np.clip(land - lakes_old, 0, 1)

    # ---------------- satellite grade ----------------
    lab = cv2.cvtColor((img * 255).astype(np.uint8), cv2.COLOR_BGR2LAB)
    tiles = int((bounds[1] - bounds[0]) / 4)  # ~4° tiles in both mosaics → the same local contrast on each side of the seam
    lab[..., 0] = cv2.createCLAHE(clipLimit=1.8, tileGridSize=(tiles, max(2, tiles * h // w))).apply(lab[..., 0])
    g = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR).astype(np.float32) / 255
    hsv = cv2.cvtColor(g, cv2.COLOR_BGR2HSV)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.18, 0, 1)
    g = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
    g = np.clip(g + 0.55 * (g - cv2.GaussianBlur(g, (0, 0), 1.4 * max(sc, 0.5))), 0, 1)  # crisp terrain
    # keep each area's original overall brightness: only local contrast/colour change, so both mosaics
    # (different resolutions → different CLAHE response) still agree with each other
    sig = 1.5 * ppd
    ratio = cv2.GaussianBlur(img.mean(2), (0, 0), sig) / (cv2.GaussianBlur(g.mean(2), (0, 0), sig) + 1e-4)
    g = np.clip(g * ratio[..., None], 0, 1)

    water_bin = (sat_land < 0.5).astype(np.uint8)
    dist = cv2.distanceTransform(water_bin, cv2.DIST_L2, 5) / max(sc, 0.4)
    L = img.mean(2)
    wl = L[water_bin > 0]
    lo, hi = np.percentile(wl, 3), np.percentile(wl, 97)
    t = np.clip((L - lo) / (hi - lo + 1e-6), 0, 1) ** 1.25
    deep, mid, shallow = rgb(3, 24, 36), rgb(8, 58, 74), rgb(34, 118, 128)
    ocean = np.where(t[..., None] < 0.5, lerp(deep, mid, t * 2), lerp(mid, shallow, t * 2 - 1))
    shelf = np.exp(-dist / 10)[..., None]  # lighter shallow shelf right along the coast
    ocean = lerp(ocean, rgb(52, 150, 156), shelf[..., 0] * 0.45)
    ocean = ocean * 0.85 + img * 0.15  # keep a little of the original bathymetry texture
    a = sat_land[..., None]
    sat = ocean * (1 - a) + g * a
    sat = paste(name, "sat", sat, bounds)
    cv2.imwrite(f"{dst}/{name}.jpg", np.clip(sat * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])

    # ---------------- engraved parchment ----------------
    rng = np.random.default_rng(5)
    water_old = (old_land < 0.5).astype(np.uint8)
    # distances in image px (engraving line widths stay ~constant on screen at each image's zoom range)
    d_w = cv2.distanceTransform(water_old, cv2.DIST_L2, 5)
    d_l = cv2.distanceTransform(1 - water_old, cv2.DIST_L2, 5)
    # land: sandy tan, relief from the shaded-relief luminance, a little hue from vegetation
    # modern reservoirs are dry valley on the old map: fill their (dark) pixels from the surrounding land
    res = np.clip(raster([g for p, g in LAKES if p.get("name") in RESERVOIRS], bounds, w, h) * 1.5, 0, 1)
    keep = 1 - res
    sig = 12 * max(sc, 0.3)
    fill = cv2.GaussianBlur(L * keep, (0, 0), sig) / (cv2.GaussianBlur(keep, (0, 0), sig) + 1e-4)
    L = L * keep + fill * res
    Ll = cv2.GaussianBlur(L, (0, 0), 0.8 * max(sc, 0.5))
    relief = Ll - cv2.GaussianBlur(Ll, (0, 0), 10 * max(sc, 0.3))
    ln = np.clip((Ll - 0.15) / 0.6, 0, 1)
    tan = lerp(rgb(184, 150, 104), rgb(236, 214, 168), ln)
    green = np.clip(img[..., 1] - img[..., 2], 0, 0.2) / 0.2 * keep  # vegetated → slightly olive
    tan = lerp(tan, rgb(176, 166, 112), green * 0.45)
    paper = cv2.resize(rng.random((h // 6 + 1, w // 6 + 1)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    landc = tan * (1 + 1.6 * relief[..., None]) * (0.94 + 0.08 * paper[..., None])
    # sea: muted teal-blue, darker offshore
    k = 1 - np.exp(-d_w / 60)
    sea = lerp(rgb(150, 188, 184), rgb(98, 142, 150), k) * (0.97 + 0.05 * paper[..., None])
    ink = rgb(62, 44, 26)
    # concentric engraved ripple lines offshore
    for band, alpha in ((4.5, 0.42), (9, 0.30), (14.5, 0.2), (21, 0.12)):
        line = np.clip(1 - np.abs(d_w - band) / 0.9, 0, 1) * (d_w > 0)
        sea = lerp(sea, rgb(60, 92, 98), line * alpha)
    a = old_land[..., None]
    par = sea * (1 - a) + landc * a
    # rivers (major ones), then the crisp coastline on top
    lon0, lon1, lat0, lat1 = bounds
    rv = np.zeros((h * 2, w * 2), np.uint8)
    for p, geom in RIVERS:
        if p.get("scalerank", 9) > (5 if name == "world" else 7):
            continue
        for ln_ in getattr(geom, "geoms", [geom]):
            c = np.asarray(ln_.coords)
            xy = np.stack([(c[:, 0] - lon0) / (lon1 - lon0) * w * 2, (lat1 - c[:, 1]) / (lat1 - lat0) * h * 2], 1)
            cv2.polylines(rv, [np.round(xy * 16).astype(np.int32)], False, 255, max(1, int(round(2.4 * sc))), cv2.LINE_AA, shift=4)
    rv = cv2.resize(rv, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    par = lerp(par, rgb(70, 112, 120), rv * 0.85)
    coast = np.clip(1.6 - (d_w + d_l) / 1.0, 0, 1)  # one of the two is 0: distance to the shoreline
    coast = cv2.GaussianBlur(coast, (0, 0), 0.5)
    par = lerp(par, ink, np.clip(coast, 0, 1) * 0.9)
    par = paste(name, "par", par, bounds)
    cv2.imwrite(f"{dst}/{name}_parch.jpg", np.clip(par * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
    print(name, w, h, "ok")
