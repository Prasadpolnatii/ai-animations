"""The test with Isaiah: the letters of a medieval Hebrew Bible as solid bodies, their hollows, and a page of text (Isaiah 40, Westminster Leningrad Codex, public domain).

    python assets/fit.py FONT TEXT.json      # -> assets/letters/fit.bin: 27 letters (points, normals, corners), their hollows as distance pictures, and the page: line, place, letter, word

FONT: Noto Serif Hebrew (SIL Open Font License). Nothing here says how many letters differ: that is counted by others and told by the narrator; which ones shine in the picture is chance.
"""
import json, pathlib, struct, sys
import cv2, numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt

import names

ABC = "אבגדהוזחטיךכלםמןנסעףפץצקרשת"; OUT = pathlib.Path(__file__).resolve().parent / "letters"; font = TTFont(sys.argv[1])
if "fvar" in font: font = instantiateVariableFont(font, {a.axisTag: (720 if a.axisTag == "wght" else a.defaultValue) for a in font["fvar"].axes})
up = font["hhea"].unitsPerEm if hasattr(font["hhea"], "unitsPerEm") else font["head"].unitsPerEm; names.THICK, names.BEVEL = .30, .035; CELL, KT = 192, 96          # a picture of 192 points shows two units: one letter and its surroundings
probe, _ = names.outlines(font, "ה"); tall = max(p[:, 1].max() for p in probe); solids, pictures, wide = [], [], []
for c in ABC:
    paths, w = names.outlines(font, c); paths = [p / tall for p in paths]; w = max(p[:, 0].max() for p in paths) - min(p[:, 0].min() for p in paths); mid = (max(p[:, 0].max() for p in paths) + min(p[:, 0].min() for p in paths)) / 2; paths = [p - [mid, 0] for p in paths]; P, N, I = names.solid(paths); solids.append((P.astype("f"), N.astype("f"), I.astype(np.uint32))); wide.append(w)
    s = 4; im = Image.new("1", (CELL * s, CELL * s)); d = ImageDraw.Draw(im); flip = sorted(paths, key=lambda p: -abs(names.area(p))); sign = np.sign(names.area(flip[0]))
    for p in flip: d.polygon([((x + 1) * KT * s, (1.42 - y) * KT * s) for x, y in p], fill=int(np.sign(names.area(p)) == sign))
    b = np.asarray(im); pictures.append(np.clip(128 + cv2.resize((edt(b) - edt(~b)).astype("f"), (CELL, CELL), interpolation=cv2.INTER_AREA) / s * 4, 0, 255).astype(np.uint8))
words = [w for v in json.load(open(sys.argv[2])) for w in v.split() if w not in ("ס", "פ")]; LINES, WIDE, GAP, SPACE = 76, 46.0, .24, .62; rows, k, wid = [], 0, 0
for line in range(LINES):
    x, row = 0.0, []
    while True:
        w = words[k % len(words)]; need = sum(wide[ABC.index(c)] + GAP for c in w)
        if x + need > WIDE: break
        for c in w: g = ABC.index(c); row.append([line, x + wide[g] / 2, g, wid]); x += wide[g] + GAP
        x += SPACE; k += 1; wid += 1
    over = WIDE - (x - SPACE - GAP); gaps = max(1, len({r[3] for r in row}) - 1); first = row[0][3]; rows += [[r[0], WIDE / 2 - (r[1] + over * (r[3] - first) / gaps), r[2], r[3]] for r in row]
with open(OUT / "fit.bin", "wb") as f:
    f.write(struct.pack("<4I", len(ABC), CELL, len(rows), LINES)); f.write(np.array(wide, "<f4").tobytes())
    for p in pictures: f.write(p.tobytes())
    for P, N, I in solids: f.write(struct.pack("<2I", len(P), len(I))); f.write(P.tobytes()); f.write(N.tobytes()); f.write(I.tobytes())
    f.write(np.array(rows, "<f4").tobytes())
print(len(rows), "letters on", LINES, "lines; points a letter:", [len(s[0]) for s in solids][:8], "tall", tall)
