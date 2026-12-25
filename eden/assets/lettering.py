"""Map names that stand in the 3D scenes, drawn once as white-on-black pictures.

    python assets/lettering.py FONT_DIR OUT_DIR     # needs fonttools, brotli, pillow
"""
import os, sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

FONTS, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)


def font(name, size):
    ttf = os.path.join(OUT, name.replace(".woff2", ".ttf"))
    if not os.path.exists(ttf):
        f = TTFont(os.path.join(FONTS, name)); f.flavor = None; f.save(ttf)
    return ImageFont.truetype(ttf, size)


SANS = "montserrat-latin-wght-normal.woff2"


def word(text, name, face=SANS, size=300, spacing=0.04, weight=None):
    f = font(face, size)
    if weight:
        f.set_variation_by_axes([weight])
    gap = size * spacing
    widths = [f.getlength(c) for c in text]
    w, h = int(sum(widths) + gap * (len(text) - 1) + size * 0.5), int(size * 1.3)
    im = Image.new("L", (w, h)); d = ImageDraw.Draw(im); x = size * 0.25
    for c, cw in zip(text, widths):
        d.text((x, h * 0.5), c, font=f, fill=255, anchor="lm"); x += cw + gap
    box = im.getbbox(); pad = int(size * 0.12)
    im = im.crop((box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad))
    im.convert("RGB").save(os.path.join(OUT, name + ".png")); print(name, im.size)


for w in ["TIGRIS", "EUPHRATES", "KARUN", "ARABIA", "IRAN"]:
    word(w, "map-" + w.lower(), SANS, 220, 0.09, 800)
word("Garden of Eden", "ui-eden", SANS, 200, 0.0, 600)                    # typed into the phone
