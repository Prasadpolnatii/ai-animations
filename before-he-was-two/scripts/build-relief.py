"""Bake a hillshade (terrain relief) into the satellite textures, so the Judean hills, the Jordan
rift and Sinai read as 3D when the map tilts.

    curl -o C1.tif https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/topography/gebco_08_rev_elev_C1_grey_geo.tif
    ~/.audio-venv/bin/python -I scripts/build-relief.py C1.tif

Elevation: NASA Blue Marble topography (GEBCO 08), tile C1 (0-90 E, 0-90 N), 120 px/degree,
one grey level per 25 m; land below sea level (the Dead Sea, the Jordan rift) reads 0. Public domain.
Writes public/textures/earth-levant-240-relief.jpg (28-38 E, 25-35 N, 240 px/degree) and
earth-europe-mena-relief.jpg (30 W-60 E, 2 S-72 N, 60 px/degree; relief east of 0 E and north of
the equator, the part this tile covers). The light comes from the north-west, 45 degrees up; heights
are exaggerated 4x so gentle hills still show; flat ground is left exactly as it was.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, "public", "textures")
dem = Image.open(sys.argv[1])
DP = 120  # DEM px per degree
STEP_M = 25.0
VE = 4.0
AZ, ALT = np.radians(315), np.radians(45)


def dem_crop(lon0, lon1, lat0, lat1, ppd):
    box = (int(lon0 * DP), int((90 - lat1) * DP), int(lon1 * DP), int((90 - lat0) * DP))
    a = np.asarray(dem.crop(box), np.float32) * STEP_M
    a = gaussian_filter(a, 1.1)  # the 25 m steps would show as terraces
    size = (round((lon1 - lon0) * ppd), round((lat1 - lat0) * ppd))
    return np.asarray(Image.fromarray(a).resize(size, Image.BICUBIC), np.float32)


def shade_factor(z, lat0, lat1, ppd):
    rows = z.shape[0]
    lat = lat1 - (np.arange(rows) + 0.5) / ppd
    dx = 111320.0 * np.cos(np.radians(lat))[:, None] / ppd
    dy = 110950.0 / ppd
    dzdx = np.gradient(z, axis=1) / dx * VE  # east
    dzdy = -np.gradient(z, axis=0) / dy * VE  # north (rows run south)
    n = np.stack([-dzdx, -dzdy, np.ones_like(z)])
    n /= np.linalg.norm(n, axis=0)
    light = np.array([np.cos(ALT) * np.sin(AZ), np.cos(ALT) * np.cos(AZ), np.sin(ALT)])
    s = np.tensordot(light, n, axes=1)
    return np.clip(1 + 1.25 * (s - np.sin(ALT)), 0.58, 1.38)


def bake(name, out, lon0, lon1, lat0, lat1, ppd, sub=None):
    tex = np.asarray(Image.open(os.path.join(TEX, name)).convert("RGB"), np.float32)
    if sub is None:
        sub = (lon0, lon1, lat0, lat1)
    s_lon0, s_lon1, s_lat0, s_lat1 = sub
    f = shade_factor(dem_crop(*sub, ppd), s_lat0, s_lat1, ppd)
    x0, y0 = round((s_lon0 - lon0) * ppd), round((lat1 - s_lat1) * ppd)
    region = tex[y0 : y0 + f.shape[0], x0 : x0 + f.shape[1]]
    tex[y0 : y0 + f.shape[0], x0 : x0 + f.shape[1]] = np.clip(region * f[..., None], 0, 255)
    Image.fromarray(tex.astype(np.uint8)).save(os.path.join(TEX, out), quality=90, optimize=True, progressive=True)
    print(out, tex.shape, f"shade {f.min():.2f}..{f.max():.2f}")


bake("earth-levant-240.jpg", "earth-levant-240-relief.jpg", 28, 38, 25, 35, 240)
bake("earth-europe-mena.jpg", "earth-europe-mena-relief.jpg", -30, 60, -2, 72, 60, sub=(0, 60, 0, 72))
