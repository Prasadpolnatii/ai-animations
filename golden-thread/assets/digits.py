"""Where the coins lie: exactly 300 coins that write "300", and the 30 of them that stay and write "30".

    python assets/digits.py OUT_DIR       # needs assets/letters/Montserrat.ttf (assets/lettering.py), pillow, numpy, scipy

digits.bin: 300 x (x, z in "300", x, z in "30" or 9 9 for a coin that goes). The figures are one high, centred on the origin, z down.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt
from scipy.optimize import linear_sum_assignment

OUT = sys.argv[1]; PX = 300; dice = np.random.default_rng(7); f = ImageFont.truetype(f"{OUT}/Montserrat.ttf", 1000)
try: f.set_variation_by_axes([700])
except Exception: pass
cap = f.getbbox("0", anchor="ls"); f = ImageFont.truetype(f"{OUT}/Montserrat.ttf", round(1000 * PX / (cap[3] - cap[1])))
try: f.set_variation_by_axes([700])
except Exception: pass


def fill(text, n, inset, gap=0.10, rounds=260):
    """n points spread evenly inside the figures, at least `inset` from their edge."""
    out, x = [], 0.0; wide = [f.getlength(c) / PX + gap for c in text]; total = sum(wide) - gap; each = [n // len(text)] * len(text)
    for c, w, k in zip(text, wide, each):
        W, H = int(w * PX) + 80, PX + 80; im = Image.new("L", (W, H), 0); ImageDraw.Draw(im).text((40, PX + 40), c, font=f, fill=255, anchor="ls"); d = distance_transform_edt(np.asarray(im) > 127) / PX; ok = np.argwhere(d > inset); p = ok[dice.choice(len(ok), k, replace=False)].astype(float); every = ok[dice.choice(len(ok), min(len(ok), 9000), replace=False)].astype(float)
        for _ in range(rounds):                                  # every point moves to the middle of what lies nearest to it
            a = np.argmin(((every[:, None] - p[None]) ** 2).sum(-1), 1); p = np.array([every[a == i].mean(0) if (a == i).any() else p[i] for i in range(k)])
        for i in range(k): j = np.argmin(((ok - p[i]) ** 2).sum(1)); p[i] = ok[j]
        out += [((q[1] - 40) / PX + x - total / 2, (q[0] - 40 - PX / 2) / PX) for q in p]; x += w
    return np.array(out)


a = fill("300", 300, 0.028); b = fill("30", 30, 0.085); cost = ((a[:, None] - b[None]) ** 2).sum(-1); cost[200:] += 50; r, c = linear_sum_assignment(cost.T); to = np.full((300, 2), 9.0); to[c] = b[r]; np.concatenate([a, to], 1).astype("<f4").tofile(f"{OUT}/digits.bin"); near = np.sqrt(((a[:, None] - a[None]) ** 2).sum(-1) + 9 * np.eye(300)).min(1); print("300 coins, closest neighbours", near.min().round(3), "typical", np.median(near).round(3), "| 30 coins, typical", np.median(np.sqrt(((b[:, None] - b[None]) ** 2).sum(-1) + 9 * np.eye(30)).min(1)).round(3))
