"""Build public/textures/earth-levant-240.jpg: NASA Blue Marble Next Generation (July 2004,
topography + bathymetry, public domain) at full 500 m resolution (240 px/degree), tile C1
(0-90 E, 0-90 N), cropped to 28-38 E, 25-35 N (the Holy Land, Sinai and the Nile).

    curl -o C1.jpg https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x21600.C1.jpg
    python -I scripts/build-levant-texture.py C1.jpg public/textures/earth-levant-240.jpg
"""
import sys

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src)
px = lambda lon, lat: (int(lon * 240), int((90 - lat) * 240))
x0, y0 = px(28, 35)
x1, y1 = px(38, 25)
im.crop((x0, y0, x1, y1)).save(out, quality=88, optimize=True, progressive=True)
