"""Build paper-style shaded-relief rasters + a DEM for the 3D terrain.

Source: AWS Terrain Tiles (terrarium encoding, open data: SRTM/GMTED/ETOPO).
Land/water mask: Natural Earth (public domain).

Usage: python build_relief.py <natural_earth_geojson_dir>
Outputs:
  public/relief/<name>.png         (web-mercator aligned raster)
  src/data/relief.json             (tile bounds for each raster)
  src/data/jerusalem_dem.json      (downsampled heights for three.js terrain)
"""
import io, json, math, sys, pathlib, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
NE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path("/tmp/claude-0/s/247676481356/scratchpad/geo")
CACHE = pathlib.Path("/tmp/claude-0/s/247676481356/scratchpad/tiles")
CACHE.mkdir(parents=True, exist_ok=True)


def lon2x(lon, z):
    return (lon + 180) / 360 * 2**z


def lat2y(lat, z):
    r = math.radians(max(-85.0, min(85.0, lat)))
    return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2**z


def tile(z, x, y):
    p = CACHE / f"{z}_{x}_{y}.png"
    if not p.exists():
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
        p.write_bytes(urllib.request.urlopen(url).read())
    a = np.asarray(Image.open(p).convert("RGB")).astype(np.float64)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def mosaic(z, x0, x1, y0, y1):
    coords = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with ThreadPoolExecutor(8) as ex:
        tiles = list(ex.map(lambda c: tile(z, *c), coords))
    rows = []
    i = 0
    for _ in range(y0, y1 + 1):
        rows.append(np.hstack(tiles[i : i + (x1 - x0 + 1)]))
        i += x1 - x0 + 1
    return np.vstack(rows)


def polys(path):
    d = json.loads(pathlib.Path(path).read_text())
    for f in d["features"]:
        g = f["geometry"]
        if g is None:
            continue
        parts = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for poly in parts:
            yield poly


def mask_for(z, x0, y0, w, h, layers, scale=1):
    m = Image.new("L", (w * scale, h * scale), 0)
    dr = ImageDraw.Draw(m)
    for path, val in layers:
        for poly in polys(path):
            for ri, ring in enumerate(poly):
                pts = [((lon2x(lon, z) - x0) * 256 * scale, (lat2y(lat, z) - y0) * 256 * scale) for lon, lat in ring]
                if len(pts) > 2:
                    dr.polygon(pts, fill=val if ri == 0 else (255 - val))
    if scale > 1:
        m = m.resize((w, h), Image.LANCZOS)
    return np.asarray(m).astype(np.float64) / 255


def hillshade(dem, cell, az=315, alt=40, exag=1.0):
    gy, gx = np.gradient(dem * exag, cell)
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    azr, altr = math.radians(360 - az + 90), math.radians(alt)
    hs = np.sin(altr) * np.cos(slope) + np.cos(altr) * np.sin(slope) * np.cos(azr - aspect)
    return np.clip(hs, 0, 1)


def lerp(a, b, t):
    return a + (b - a) * t[..., None]


def build(name, z, bbox, exag, land_src, smooth=0.0, contour=0, shade_k=0.22):
    lon0, lat0, lon1, lat1 = bbox
    x0, x1 = int(lon2x(lon0, z)), int(lon2x(lon1, z))
    y0, y1 = int(lat2y(lat1, z)), int(lat2y(lat0, z))
    dem = mosaic(z, x0, x1, y0, y1)
    if smooth:
        from scipy.ndimage import gaussian_filter
        dem = gaussian_filter(dem, smooth)
    h, w = dem.shape
    lat_c = (lat0 + lat1) / 2
    cell = 40075016 * math.cos(math.radians(lat_c)) / (256 * 2**z)
    land = mask_for(z, x0, y0, w, h, [(land_src, 255)], scale=2)
    lakes = mask_for(z, x0, y0, w, h, [(NE / "lakes.json", 255)], scale=2)
    water = np.clip((1 - land) + lakes, 0, 1)

    hs = hillshade(dem, cell, exag=exag)
    hs = (hs - hs.mean()) / (hs.std() + 1e-6)
    shade = np.clip(1 + hs * shade_k, 0.5, 1.35)

    # Warm "paper atlas" hypsometric tint.
    e = np.clip(dem, -450, 2600)
    t_low = np.clip((e + 450) / 900, 0, 1)
    t_hi = np.clip((e - 450) / 2150, 0, 1)
    c_dead = np.array([226, 205, 165.0])  # below sea level: warm sand
    c_low = np.array([233, 221, 192.0])
    c_mid = np.array([214, 192, 150.0])
    c_high = np.array([181, 152, 112.0])
    landc = lerp(lerp(c_dead, c_low, t_low), lerp(c_mid, c_high, t_hi), (e > 450).astype(float) * 1.0)
    landc = landc * shade[..., None]
    # Warm the shadows (burnt umber) so relief reads as ink on paper, not grey.
    sh = np.clip(1 - shade, 0, 1)[..., None]
    landc = landc - sh * np.array([0.0, 14.0, 34.0])
    if contour:
        # Topographic contour lines every `contour` metres (index line every 5th).
        from scipy.ndimage import gaussian_filter
        es = gaussian_filter(dem, 1.2)
        band = np.floor(es / contour)
        edge = (band != np.roll(band, 1, 0)) | (band != np.roll(band, 1, 1))
        index = edge & (np.mod(band, 5) == 0)
        landc = landc * (1 - 0.18 * edge[..., None]) * (1 - 0.14 * index[..., None])

    # Water: muted slate-teal, darker with depth, faint coastal halo.
    depth = np.clip(-dem / 3000, 0, 1)
    c_sh = np.array([170, 186, 180.0])
    c_dp = np.array([120, 142, 142.0])
    waterc = lerp(c_sh, c_dp, depth)
    halo = np.asarray(Image.fromarray((land * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))) / 255
    waterc = waterc * (1 - 0.10 * halo[..., None]) + 18 * halo[..., None]
    lakec = np.array([128, 156, 160.0])
    waterc = waterc * (1 - lakes[..., None]) + lakec * lakes[..., None]

    img = landc * (1 - water[..., None]) + waterc * water[..., None]
    img = np.clip(img, 0, 255).astype(np.uint8)
    out = ROOT / "public/relief" / f"{name}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img).save(out, optimize=True)
    print(name, img.shape, "tiles", (x0, x1), (y0, y1))
    return {"name": name, "file": f"relief/{name}.png", "z": z, "x0": x0, "y0": y0,
            "w": w, "h": h}, dem


def main():
    meta = []
    ne_land50 = NE / "ne_50m_land.geojson"
    ne_land10 = ROOT / "src/data/land_levant.json"  # 10m land, pre-clipped
    # Lakes file for the mask: reuse the clipped one written by mapshaper.
    (NE / "lakes.json").write_text((ROOT / "src/data/lakes.json").read_text())

    m, _ = build("med_z6", 6, (-12, 22, 46, 54), 12, ne_land50); meta.append(m)
    m, _ = build("levant_z8", 8, (29.5, 28.0, 40.5, 36.0), 6, ne_land10); meta.append(m)
    m, _ = build("judea_z10", 10, (34.4, 30.9, 36.1, 32.85), 3, ne_land10, contour=100); meta.append(m)
    m, dem = build("jerusalem_z12", 12, (35.0, 31.6, 35.6, 31.95), 1.5, ne_land10, contour=50); meta.append(m)

    (ROOT / "src/data/relief.json").write_text(json.dumps(meta, indent=1))

    # High-detail city raster + DEM for the three.js terrain (not part of the 2D
    # map stack, so it is not added to relief.json).
    m14, dem14 = build("jerusalem_z14", 14, (35.17, 31.735, 35.31, 31.83), 1.6, ne_land10, smooth=2.5, contour=20, shade_k=0.3)
    step = 3
    d = dem14[::step, ::step]
    (ROOT / "src/data/jerusalem_dem.json").write_text(json.dumps({
        "z": m14["z"], "x0": m14["x0"], "y0": m14["y0"], "w": m14["w"], "h": m14["h"], "step": step,
        "cols": d.shape[1], "rows": d.shape[0],
        "heights": [int(round(v)) for v in d.flatten()],
    }))
    print("dem", d.shape, d.min(), d.max())


if __name__ == "__main__":
    main()
