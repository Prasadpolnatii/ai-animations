"""Extra data for the episode's 3D shots and charts.

  public/relief/<region>.png + src/data/dem_<region>.json   3D terrain regions
  public/tex/globe.jpg                                       paper-style world (equirectangular)
  src/data/ascent.json                                       Jericho -> Jerusalem elevation profile

Usage: python build_terrain3d.py [natural_earth_dir]
Same sources as build_relief.py (AWS terrain tiles, Natural Earth).
"""
import json, math, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_relief as R  # noqa: E402

ROOT = R.ROOT
LAND10 = ROOT / "src/data/land_levant.json"
(R.NE / "lakes.json").write_text((ROOT / "src/data/lakes.json").read_text())


def region(name, z, bbox, exag, step, smooth, contour, shade_k=0.26):
    m, dem = R.build(name, z, bbox, exag, LAND10, smooth=smooth, contour=contour, shade_k=shade_k)
    # Flatten the open sea to sea level (bathymetry would show as a deep pit in 3D);
    # inland lakes (Galilee, Dead Sea) are inside the land mask and keep their levels.
    land = R.mask_for(z, m["x0"], m["y0"], m["w"], m["h"], [(LAND10, 255)])
    dem = np.where((land < 0.5) & (dem < 0), -8.0, dem)
    d = dem[::step, ::step]
    (ROOT / f"src/data/dem_{name}.json").write_text(json.dumps({
        "z": m["z"], "x0": m["x0"], "y0": m["y0"], "w": m["w"], "h": m["h"], "step": step,
        "cols": d.shape[1], "rows": d.shape[0], "heights": [int(round(v)) for v in d.flatten()],
    }))
    print("dem", name, d.shape, int(d.min()), int(d.max()))


def globe():
    z = 4
    n = 2**z
    merc = R.mosaic(z, 0, n - 1, 0, n - 1)  # 4096 x 4096 mercator
    W, H = 4096, 2048
    lat = 90 - (np.arange(H) + 0.5) / H * 180
    lat_c = np.clip(lat, -85, 85)
    r = np.radians(lat_c)
    ym = (1 - np.log(np.tan(r) + 1 / np.cos(r)) / math.pi) / 2 * merc.shape[0]
    rows = np.clip(ym.astype(int), 0, merc.shape[0] - 1)
    cols = np.clip(((np.arange(W) + 0.5) / W * merc.shape[1]).astype(int), 0, merc.shape[1] - 1)
    dem = merc[rows][:, cols]
    # Land mask from Natural Earth 50m in equirectangular space.
    m = Image.new("L", (W * 2, H * 2), 0)
    dr = ImageDraw.Draw(m)
    for poly in R.polys(R.NE / "ne_50m_land.geojson"):
        for ri, ring in enumerate(poly):
            pts = [((lon + 180) / 360 * W * 2, (90 - la) / 180 * H * 2) for lon, la in ring]
            if len(pts) > 2:
                dr.polygon(pts, fill=255 if ri == 0 else 0)
    land = np.asarray(m.resize((W, H), Image.LANCZOS)).astype(float) / 255
    cell = 40075016 / W
    hs = R.hillshade(dem, cell, exag=14)
    hs = (hs - hs.mean()) / (hs.std() + 1e-6)
    shade = np.clip(1 + hs * 0.2, 0.6, 1.3)
    e = np.clip(dem, 0, 4000)
    t = np.clip(e / 2500, 0, 1)
    landc = R.lerp(np.array([232, 220, 190.0]), np.array([186, 156, 114.0]), t) * shade[..., None]
    depth = np.clip(-dem / 5000, 0, 1)
    waterc = R.lerp(np.array([150, 170, 166.0]), np.array([92, 116, 120.0]), depth)
    halo = np.asarray(Image.fromarray((land * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))) / 255
    waterc = waterc + 22 * halo[..., None]
    img = landc * land[..., None] + waterc * (1 - land[..., None])
    out = ROOT / "public/tex/globe.jpg"
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(out, quality=90)
    print("globe", out)


def ascent():
    # Herodian Jericho -> Khan el-Ahmar -> Ma'ale Adumim -> Bethany -> Mount of Olives -> Temple.
    route = [(35.4440, 31.8560), (35.4245, 31.8467), (35.395, 31.840), (35.370, 31.831), (35.3435, 31.8215), (35.320, 31.810),
             (35.298, 31.795), (35.278, 31.781), (35.2615, 31.7712), (35.2445, 31.7785), (35.2354, 31.7781)]
    z = 13
    xs = [R.lon2x(a, z) for a, _ in route]
    ys = [R.lat2y(b, z) for _, b in route]
    x0, x1, y0, y1 = int(min(xs)), int(max(xs)), int(min(ys)), int(max(ys))
    dem = R.mosaic(z, x0, x1, y0, y1)
    from scipy.ndimage import gaussian_filter
    dem = gaussian_filter(dem, 2)
    pts = []
    dist = 0.0
    for i in range(len(route) - 1):
        a, b = route[i], route[i + 1]
        seg = R_km(a, b)
        k = max(2, int(seg / 0.1))
        for j in range(k):
            t = j / k
            lon, lat = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            px = (R.lon2x(lon, z) - x0) * 256
            py = (R.lat2y(lat, z) - y0) * 256
            pts.append([round(dist + seg * t, 3), round(float(dem[int(py), int(px)]), 1), lon, lat])
        dist += seg
    lon, lat = route[-1]
    pts.append([round(dist, 3), round(float(dem[int((R.lat2y(lat, z) - y0) * 256), int((R.lon2x(lon, z) - x0) * 256)]), 1), lon, lat])
    (ROOT / "src/data/ascent.json").write_text(json.dumps({"route": route, "profile": pts}))
    e = [p[1] for p in pts]
    print("ascent km", round(dist, 1), "min", min(e), "max", max(e))


def R_km(a, b):
    k = math.pi / 180
    dlat, dlon = (b[1] - a[1]) * k, (b[0] - a[0]) * k
    h = math.sin(dlat / 2) ** 2 + math.cos(a[1] * k) * math.cos(b[1] * k) * math.sin(dlon / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


if __name__ == "__main__":
    ascent()
    region("wilderness_z13", 13, (35.15, 31.70, 35.50, 31.90), 1.5, 4, 1.5, 50)
    region("galilee_z12", 12, (35.15, 32.60, 35.72, 32.97), 1.5, 3, 1.0, 50)
    region("levant_z10", 10, (34.2, 30.9, 36.5, 33.5), 3, 4, 0.8, 200)
    globe()
