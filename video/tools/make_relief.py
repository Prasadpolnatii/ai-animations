"""Natural Earth I shaded relief (public domain) → one raster in MapView's exact base Mercator space.

usage (from video/): python3 tools/make_relief.py NE1_HR_LC_SR_W_DR.tif NE_VECTOR_DIR
Writes public/map/relief.jpg + src/data/relief.json, and re-clips the vectors to src/data/geo/neareast.json.

Projection: identical to src/components/MapView.tsx — d3 geoMercator fitted so lon 24–56 / lat 20–42 fills
1920×1080. Its scale/translate are passed in from d3 itself (see PROJ below) so raster and vectors line up.
"""
import json
import math
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import map_coordinates
from shapely.geometry import box, mapping, shape

Image.MAX_IMAGE_PIXELS = None
TIF, NE = sys.argv[1], sys.argv[2]
PROJ = {"scale": 2385.2184065273946, "translate": [-705.1965829230257, 1930.040569159468]}  # from d3 fitSize
S, (TX, TY) = PROJ["scale"], PROJ["translate"]
LON0, LON1, LAT0, LAT1 = 15.0, 60.0, 15.0, 45.0  # coverage (wider than the fitted window, for Delphi etc.)
K = 2.0  # raster pixels per base unit

def px(lon, lat):
    return TX + S * math.radians(lon), TY - S * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))

X0, Y0 = px(LON0, LAT1)
X1, Y1 = px(LON1, LAT0)
W, H = int((X1 - X0) * K), int((Y1 - Y0) * K)

# ---- sample the equirectangular source (60 px/deg) into Mercator
src = Image.open(TIF)
sx0, sy0 = int((LON0 + 180) * 60) - 4, int((90 - LAT1) * 60) - 4
sx1, sy1 = int((LON1 + 180) * 60) + 4, int((90 - LAT0) * 60) + 4
crop = np.asarray(src.crop((sx0, sy0, sx1, sy1)), dtype=np.float32) / 255.0
xs = X0 + (np.arange(W) + 0.5) / K
ys = Y0 + (np.arange(H) + 0.5) / K
lon = np.degrees((xs - TX) / S)
lat = np.degrees(2 * np.arctan(np.exp((TY - ys) / S)) - np.pi / 2)
col = (lon + 180) * 60 - sx0 - 0.5
row = (90 - lat) * 60 - sy0 - 0.5
R, C = np.meshgrid(row, col, indexing="ij")
rgb = np.stack([map_coordinates(crop[..., c], [R, C], order=3, mode="nearest") for c in range(3)], -1).clip(0, 1)

# ---- land / water mask from the very same Natural Earth vectors the map draws
def poly_mask(fc_path, clip):
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for f in json.load(open(fc_path))["features"]:
        g = shape(f["geometry"])
        if not g.intersects(clip):
            continue
        g = g.intersection(clip)
        for p in getattr(g, "geoms", [g]):
            if p.geom_type != "Polygon":
                continue
            ring = lambda r: [((px(x, y)[0] - X0) * K, (px(x, y)[1] - Y0) * K) for x, y in r.coords]
            d.polygon(ring(p.exterior), fill=255)
            for hole in p.interiors:
                d.polygon(ring(hole), fill=0)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255.0

clip = box(LON0 - 1, LAT0 - 1, LON1 + 1, LAT1 + 1)
land = poly_mask(f"{NE}/ne_10m_land.geojson", clip) * (1 - poly_mask(f"{NE}/ne_10m_lakes.geojson", clip))

# ---- dark museum grade: relief kept, colour muted, warm stone land vs deep teal sea
lum = (0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2])[..., None]
muted = lum + (rgb - lum) * 0.35                             # 35 % of the land-cover colour
relief = np.clip((muted - 0.22) * 1.45, 0, 1) ** 1.15        # expand the shading
land_rgb = np.array([0.062, 0.055, 0.044]) + relief * np.array([0.30, 0.265, 0.215])
yy = np.linspace(0, 1, H)[:, None, None]
sea_rgb = np.array([0.035, 0.063, 0.075]) + 0.012 * yy       # faint vertical falloff
# a soft shelf glow just off the coast
shelf = np.asarray(Image.fromarray((land * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14)), dtype=np.float32) / 255.0
sea_rgb = sea_rgb + shelf[..., None] * np.array([0.02, 0.045, 0.05])
out = land[..., None] * land_rgb + (1 - land[..., None]) * sea_rgb
img = Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8))
import os
os.makedirs("public/map", exist_ok=True)
img.save("public/map/relief.jpg", quality=90, optimize=True, progressive=True)
json.dump({"x": X0, "y": Y0, "width": X1 - X0, "height": Y1 - Y0, "px": [W, H],
           "source": "Natural Earth I with Shaded Relief, Water and Drainages (public domain)"},
          open("src/data/relief.json", "w"), indent=1)
print("relief", W, H)

# ---- vectors re-clipped to the same coverage
def clipfc(name, props=()):
    out = []
    for f in json.load(open(f"{NE}/{name}.geojson"))["features"]:
        g = shape(f["geometry"])
        if not g.intersects(clip):
            continue
        g = g.intersection(clip).simplify(0.004, preserve_topology=True)
        if not g.is_empty:
            out.append({"type": "Feature", "properties": {k: f["properties"].get(k) for k in props}, "geometry": mapping(g)})
    return {"type": "FeatureCollection", "features": out}

def rnd(o):
    if isinstance(o, float):
        return round(o, 4)
    if isinstance(o, (list, tuple)):
        return [rnd(x) for x in o]
    if isinstance(o, dict):
        return {k: rnd(v) for k, v in o.items()}
    return o

geo = rnd({"land": clipfc("ne_10m_land"), "countries": clipfc("ne_10m_admin_0_countries", ("NAME",)),
           "lakes": clipfc("ne_10m_lakes", ("name",)), "rivers": clipfc("ne_10m_rivers_lake_centerlines", ("name",))})
json.dump(geo, open("src/data/geo/neareast.json", "w"), separators=(",", ":"))
print("vectors", os.path.getsize("src/data/geo/neareast.json") // 1024, "KB")
