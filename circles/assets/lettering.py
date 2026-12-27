"""Names written into the sand.    python3 assets/lettering.py public/fonts assets/letters

sand-names.png: for every spot how far it is from the edge of its letter (0.5 = on it), one name in each colour channel. lens/world.h lets them stand up out of the sea.
"""
import glob
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

FONTS, OUT = sys.argv[1], sys.argv[2]
f = next(p for p in sorted(glob.glob(FONTS + "/*")) if "ontserrat" in p and p.lower().endswith((".ttf", ".woff2", ".otf")))
if f.endswith(".woff2"):
    from fontTools.ttLib import TTFont
    t = TTFont(f); t.flavor = None; f = "/tmp/montserrat.ttf"; t.save(f)


def font(size):
    q = ImageFont.truetype(f, size)
    try: q.set_variation_by_axes([900])
    except Exception: pass
    return q


def names(words, out, w=1600, h=400):
    D = []
    for k in words:
        im = Image.new("L", (w, h), 0); size = 330
        while True:
            q = font(size); b = q.getbbox(k)
            if b[2] - b[0] < w - 90 and b[3] - b[1] < h - 90: break
            size -= 6
        ImageDraw.Draw(im).text(((w - (b[2] - b[0])) / 2 - b[0], (h - (b[3] - b[1])) / 2 - b[1]), k, font=q, fill=255); a = np.asarray(im) > 128
        n = gaussian_filter(np.random.default_rng(3).standard_normal((h, w)), 14) * 60; Y, X = np.mgrid[0:h, 0:w].astype("f"); a = map_coordinates(a.astype("f"), [Y + n, X + n], order=1) > .5          # a finger is no ruler
        D.append(np.clip(.5 + (distance_transform_edt(a) - distance_transform_edt(~a)) / 90, 0, 1))
    Image.fromarray((np.stack(D, -1) * 255).astype(np.uint8)).save(f"{OUT}/{out}.png", optimize=True); print(out, "written")


names(("ROME", "SYRACUSE", "CARTHAGE"), "sand-names")          # Carthage is not used in the film
