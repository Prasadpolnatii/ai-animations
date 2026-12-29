"""The words that stand up out of the metal.    python3 assets/lettering.py public/fonts assets/letters

names-N.png: for every spot how far it is from the edge of its letter (0.5 = on it, 1 step = 45 pixels), one word in each colour channel.
"""
import glob
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter

FONTS, OUT = sys.argv[1], pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
f = next(p for p in sorted(glob.glob(FONTS + "/*")) if "ontserrat" in p and p.lower().endswith((".ttf", ".woff2", ".otf")))
if f.endswith(".woff2"):
    from fontTools.ttLib import TTFont
    t = TTFont(f); t.flavor = None; f = "/tmp/montserrat.ttf"; t.save(f)


def font(size):
    q = ImageFont.truetype(f, size)
    q.set_variation_by_axes([800])
    return q


def names(words, out, w=1600, h=400):
    planes = []
    for k in words:
        im = Image.new("L", (w, h), 0); size = 330
        while True:
            q = font(size); b = q.getbbox(k)
            if b[2] - b[0] < w - 90 and b[3] - b[1] < h - 90: break
            size -= 6
        ImageDraw.Draw(im).text(((w - (b[2] - b[0])) / 2 - b[0], (h - (b[3] - b[1])) / 2 - b[1]), k, font=q, fill=255); a = gaussian_filter(np.asarray(im).astype("f"), 3) > 127
        planes.append(np.clip(.5 + (distance_transform_edt(a) - distance_transform_edt(~a)) / 90, 0, 1))
    Image.fromarray((np.stack(planes, -1) * 255).astype(np.uint8)).save(OUT / f"{out}.png", optimize=True); print(out, words)


names(("LYDIA", "PERSIA", "SARDIS"), "names-1")
names(("PATMOS", "ASIA", "SARDIS"), "names-2")
