"""Download and prepare the map imagery (run once; needs Pillow + numpy).

  NASA Blue Marble Next Generation, topography + bathymetry, July 2004
    - whole world, 5400x2700             -> globe texture
    - tile C1 (0..90E, 0..90N), 21600^2  -> eastern Mediterranean map + Judea inset
  Natural Earth "SR_HR" shaded relief (1:10m)
    - blended over the Blue Marble land so mountains read like the channel's maps

Writes public/geo/bluemarble_{globe,mideast,judea}.jpg

    python scripts/prep_imagery.py [--cache .imagery-cache]
"""
import argparse, os, urllib.request, zipfile
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

Image.MAX_IMAGE_PIXELS = None
BM = "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july"
SOURCES = {
    "world.jpg": f"{BM}/world.topo.bathy.200407.3x5400x2700.jpg",
    "C1.jpg": f"{BM}/world.topo.bathy.200407.3x21600x21600.C1.jpg",
    "SR_HR.zip": "https://naciscdn.org/naturalearth/10m/raster/SR_HR.zip",
}
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "geo")


def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    for name, url in SOURCES.items():
        path = os.path.join(cache, name)
        if not os.path.exists(path):
            print("downloading", url)
            urllib.request.urlretrieve(url, path)
    tif = os.path.join(cache, "SR_HR.tif")
    if not os.path.exists(tif):
        with zipfile.ZipFile(os.path.join(cache, "SR_HR.zip")) as z:
            z.extract("SR_HR.tif", cache)
    return cache


def relief(sr, a, box, strength):
    """multiply Natural Earth hillshade onto the land pixels of a Blue Marble crop"""
    lon0, lon1, lat0, lat1 = box
    crop = sr.crop((round((lon0 + 180) * 60), round((90 - lat1) * 60), round((lon1 + 180) * 60), round((90 - lat0) * 60)))
    h = np.asarray(crop.convert("L").resize((a.shape[1], a.shape[0]), Image.BICUBIC), dtype=np.float32)
    f = np.clip(h / np.median(h), 0.55, 1.3) ** strength
    land = ((a[..., 2] < a[..., 0] * 1.15) | (a[..., 2] < 90)).astype(np.float32)  # Blue Marble water is blue-dominant
    return np.clip(a * (1 + (f - 1) * land)[..., None], 0, 255).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default=".imagery-cache")
    c = fetch(ap.parse_args().cache)
    os.makedirs(OUT, exist_ok=True)
    sr = Image.open(os.path.join(c, "SR_HR.tif"))

    world = Image.open(os.path.join(c, "world.jpg")).convert("RGB").resize((4096, 2048), Image.LANCZOS)
    a = np.asarray(world, dtype=np.float32)
    h = np.asarray(sr.convert("L").resize(world.size, Image.BOX), dtype=np.float32)
    f = np.clip(h / np.median(h), 0.55, 1.3) ** 0.7
    land = ((a[..., 2] < a[..., 0] * 1.15) | (a[..., 2] < 90)).astype(np.float32)
    Image.fromarray(np.clip(a * (1 + (f - 1) * land)[..., None], 0, 255).astype(np.uint8)).save(os.path.join(OUT, "bluemarble_globe.jpg"), quality=92)

    c1 = Image.open(os.path.join(c, "C1.jpg"))  # 0..90E, 90N..0, 240 px/degree
    crop = lambda lon0, lon1, lat0, lat1: c1.crop((round(lon0 * 240), round((90 - lat1) * 240), round(lon1 * 240), round((90 - lat0) * 240)))
    wide_box = (24.0, 48.0, 24.0, 44.0)
    wide = np.asarray(crop(*wide_box).resize((4096, 3413), Image.LANCZOS), dtype=np.float32)
    Image.fromarray(relief(sr, wide, wide_box, 0.9)).save(os.path.join(OUT, "bluemarble_mideast.jpg"), quality=90)

    judea_box = (34.0, 36.4, 30.6, 32.6)
    ins = crop(*judea_box)
    ins = ins.resize((ins.width * 3, ins.height * 3), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    ins = np.asarray(ImageEnhance.Contrast(ins).enhance(1.08), dtype=np.float32)
    Image.fromarray(relief(sr, ins, judea_box, 0.6)).save(os.path.join(OUT, "bluemarble_judea.jpg"), quality=92)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
