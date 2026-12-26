"""Turn words into rows of satin stitches, as an embroiderer fills a letter.

    python assets/lettering.py FONT_DIR OUT_DIR      # needs fonttools, brotli, pillow, numpy

words.bin: how many words; then for each: its length, its letters, its width, how many stitches, and the two ends of each stitch
(x, y, x, y). The capital letters are one high; y = 0 is the line they stand on.
"""
import os, struct, sys
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

FONTS, OUT = sys.argv[1], sys.argv[2]
WORDS = ["EVEREST", "GANGES", "INDIA", "KERALA", "MUZIRIS", "ARABIA", "RED SEA", "EGYPT", "JERUSALEM", "BETHANY", "HIMALAYA", "OCEAN", "NILE", "PERSIA"]
SLANT, ROW, PX = 62.0, 0.050, 220                              # degrees the stitches lean, distance between them, pixels a capital is high

os.makedirs(OUT, exist_ok=True); ttf = os.path.join(OUT, "Montserrat.ttf"); f = TTFont(os.path.join(FONTS, "Montserrat-latin.woff2")); f.flavor = None; f.save(ttf)
def font(size):
    q = ImageFont.truetype(ttf, size)
    try: q.set_variation_by_axes([800])
    except Exception: pass
    return q
face = font(1000); cap = -face.getbbox("H", anchor="ls")[1]; size = round(1000 * PX / cap); face = font(size)
with open(os.path.join(OUT, "words.bin"), "wb") as o:
    o.write(struct.pack("<I", len(WORDS)))
    for word in WORDS:
        gap = 0.10 * PX; x, spots = 0.0, []
        for c in word: spots.append((c, x)); x += face.getlength(c) + gap
        wide = x - gap; rows = []
        for c, at in spots:
            if c == " ": continue
            w = int(face.getlength(c)) + 40; im = Image.new("L", (w, PX + 60), 0); ImageDraw.Draw(im).text((20, PX + 30), c, font=face, fill=255, anchor="ls"); a = np.asarray(im) > 127; h, w = a.shape
            u = np.array([np.cos(np.radians(SLANT)), -np.sin(np.radians(SLANT))]); n = np.array([-u[1], u[0]]); mid = np.array([w / 2, h / 2]); reach = np.hypot(w, h) / 2; s = np.arange(-reach, reach, 1.0)
            for k in np.arange(-reach, reach, ROW * PX):       # walk along slanting lines and note where they enter and leave the letter
                p = mid + n * k + np.outer(s, u); i, j = np.round(p[:, 0]).astype(int), np.round(p[:, 1]).astype(int); ok = (i >= 0) & (i < w) & (j >= 0) & (j < h); on = np.zeros(len(s), bool); on[ok] = a[j[ok], i[ok]]; e = np.flatnonzero(np.diff(np.concatenate([[0], on.view(np.int8), [0]])))
                for b, c2 in zip(e[::2], e[1::2]):
                    if c2 - b < 5: continue
                    A, B = p[b], p[c2 - 1]; rows.append(((A[0] - 20 + at) / PX, (PX + 30 - A[1]) / PX, (B[0] - 20 + at) / PX, (PX + 30 - B[1]) / PX))
        rows = np.array(rows, "<f4"); o.write(struct.pack("<I", len(word))); o.write(word.encode()); o.write(struct.pack("<fI", wide / PX, len(rows))); o.write(rows.tobytes()); print(word, f"{wide / PX:.2f} wide,", len(rows), "stitches")
