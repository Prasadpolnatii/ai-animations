"""Build the globe's satellite textures from NASA Blue Marble Next Generation.

Source (public domain, NASA Earth Observatory): July 2004, topography + bathymetry, 21600x10800
https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x10800.jpg

    curl -L -o /tmp/bm.jpg <URL above>
    python -m pip install pillow
    python scripts/build-textures.py /tmp/bm.jpg

Writes public/textures/earth-8k.jpg (whole globe, 8192x4096: WebGL's texture limit here) and
public/textures/earth-europe-mena.jpg (full 60 px/degree crop for the close-up beats). The crop
bounds must match REGION in src/components/SatelliteGlobe.tsx. Colour grading (darkening,
contrast, limb shading) happens in the shader, not here, so it can be tuned without rebuilding.
"""

import os
import sys

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
REGION = (-30, 60, -2, 72)  # lon0, lon1, lat0, lat1 (degrees)

src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "textures")
os.makedirs(out, exist_ok=True)

im = Image.open(src)
im.load()
ppd = im.width / 360
im.resize((8192, 4096), Image.LANCZOS).save(os.path.join(out, "earth-8k.jpg"), quality=86, optimize=True, progressive=True)
lon0, lon1, lat0, lat1 = REGION
box = (round((lon0 + 180) * ppd), round((90 - lat1) * ppd), round((lon1 + 180) * ppd), round((90 - lat0) * ppd))
im.crop(box).save(os.path.join(out, "earth-europe-mena.jpg"), quality=86, optimize=True, progressive=True)
print("textures written to", out)
