"""Builds the lit base map for concept D (2x: 2560x1440).

Same orthographic projection as the composition (src/map-config.json). NASA Blue Marble
gives the land colour, the three-globe elevation map gives hillshade relief, and the
Natural Earth 1:10m land rings (from land-rings.mjs) give a crisp land/sea mask.
The grade is the channel's palette: deep navy sea, bronze land, warm light around Judaea.

    python3 scripts/basemap.py <rings.json> public/basemap.jpg
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

HERE = __file__.rsplit("/", 2)[0]
TEX = HERE + "/../node_modules/three-globe/example/img/"
cfg = json.load(open(HERE + "/src/map-config.json"))
S = 2
W, H = cfg["width"] * S, cfg["height"] * S
K = cfg["scale"] * S
lam0, phi0 = np.radians(cfg["lon0"]), np.radians(cfg["lat0"])


def forward(lon, lat):
    lam, phi = np.radians(lon), np.radians(lat)
    x = np.cos(phi) * np.sin(lam - lam0)
    y = np.cos(phi0) * np.sin(phi) - np.sin(phi0) * np.cos(phi) * np.cos(lam - lam0)
    return x, y


jx, jy = forward(*cfg["jerusalem"])
TX = cfg["jerusalemAt"][0] * S - K * jx
TY = cfg["jerusalemAt"][1] * S + K * jy

# inverse orthographic for every output pixel
yy, xx = np.mgrid[0:H, 0:W].astype(np.float64) + 0.5
X = (xx - TX) / K
Y = -(yy - TY) / K
rho = np.sqrt(X * X + Y * Y)
c = np.arcsin(np.clip(rho, 0, 1))
sc, cc = np.sin(c), np.cos(c)
lat = np.degrees(np.arcsin(cc * np.sin(phi0) + np.where(rho > 0, Y * sc * np.cos(phi0) / np.maximum(rho, 1e-12), 0)))
lon = np.degrees(lam0 + np.arctan2(X * sc, rho * cc * np.cos(phi0) - Y * sc * np.sin(phi0)))


def sample(img, lon, lat):
    """Bilinear sample of an equirectangular texture."""
    a = np.asarray(img).astype(np.float32)
    h, w = a.shape[:2]
    u = (lon + 180) / 360 * w - 0.5
    v = (90 - lat) / 180 * h - 0.5
    u0 = np.floor(u).astype(int); v0 = np.floor(v).astype(int)
    fu = (u - u0)[..., None] if a.ndim == 3 else u - u0
    fv = (v - v0)[..., None] if a.ndim == 3 else v - v0
    u0 %= w; u1 = (u0 + 1) % w
    v0 = np.clip(v0, 0, h - 1); v1 = np.clip(v0 + 1, 0, h - 1)
    return (a[v0, u0] * (1 - fu) * (1 - fv) + a[v0, u1] * fu * (1 - fv)
            + a[v1, u0] * (1 - fu) * fv + a[v1, u1] * fu * fv)


bm = sample(Image.open(TEX + "earth-blue-marble.jpg"), lon, lat) / 255.0
elev = sample(Image.open(TEX + "earth-topology.png"), lon, lat)
# the elevation map is coarse at this zoom: smooth it so the relief has no stair steps
elev = gaussian_filter(elev, 5) / 255.0

# crisp land mask: even-odd fill of the projected Natural Earth rings
rings = json.load(open(sys.argv[1]))
mask = np.zeros((H, W), bool)
for r in rings:
    if len(r) < 3:
        continue
    im = Image.new("1", (W, H), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in r], fill=1)
    mask ^= np.asarray(im)
# the clipped outer ring can flip the even-odd parity: Jerusalem must be on land
jpx = [int(round(v * S)) for v in cfg["jerusalemAt"]]
if not mask[jpx[1], jpx[0] + 20]:  # a little east of Jerusalem, inland
    mask = ~mask
land = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))) / 255.0

# hillshade, light from the upper left
ex = np.gradient(elev, axis=1) * 70
ey = np.gradient(elev, axis=0) * 70
shade = np.clip(1 + (-0.7 * ex - 0.7 * ey), 0.75, 1.3)

# angular distance from Jerusalem, for the warm light
jl, jp = np.radians(cfg["jerusalem"])
lr, pr = np.radians(lon), np.radians(lat)
d = np.arccos(np.clip(np.sin(jp) * np.sin(pr) + np.cos(jp) * np.cos(pr) * np.cos(lr - jl), -1, 1))
warm = np.exp(-(d / np.radians(12)) ** 2)            # broad pool of light
core = np.exp(-(d / np.radians(3.2)) ** 2)          # land right around Judaea is held darker so the highlight pops

# land: Blue Marble luminance mapped onto a bronze-to-sand ramp, relief on top
lum = (0.3 * bm[..., 0] + 0.55 * bm[..., 1] + 0.15 * bm[..., 2])
t = np.clip(lum * 1.4, 0, 1) ** 1.1
dark = np.array([46, 32, 18]) / 255
lite = np.array([214, 168, 98]) / 255
landc = dark + (lite - dark) * t[..., None]
landc *= (0.34 + 0.5 * warm - 0.34 * core)[..., None]
landc *= shade[..., None]

# sea: deep navy, slightly lifted in the shallows and near Jerusalem
shallow = np.clip((bm[..., 2] - 0.18) * 2.2, 0, 1)
sea = np.array([5, 11, 28]) / 255 + np.array([5, 12, 26]) / 255 * shallow[..., None]
sea = sea + np.array([0.09, 0.07, 0.04]) * warm[..., None]

out = sea * (1 - land[..., None]) + landc * land[..., None]

# soft coastal halo on the sea side, so the coast reads at small sizes
halo = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))) / 255.0
out += np.array([0.16, 0.11, 0.05]) * (halo * (1 - land) * (0.5 + warm))[..., None]

# vignette toward the frame edges
vx = (xx / W - 0.42) / 0.75
vy = (yy / H - 0.5) / 0.75
out *= np.clip(1.08 - 0.55 * (vx * vx + vy * vy), 0.35, 1)[..., None]

Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(sys.argv[2], quality=93)
print("wrote", sys.argv[2], "land px", mask.mean().round(3))
