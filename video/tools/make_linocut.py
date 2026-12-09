"""Linocut treatment for the v2 "Empire" world: a real museum photo becomes cream ink on transparency.

Nothing is invented: every mark comes from the photo's own light and shadow (local contrast, then a
two-level cut), so the carved relief stays the real object. Output is RGBA (cream ink, alpha = ink).

usage (from video/): python3 tools/make_linocut.py SRC.jpg OUT.png [--crop x0,y0,x1,y1] [--width 2400]
                      [--detail 18] [--thresh 0.02] [--fill 0.55]
  --detail  radius (px at output width) of the local-contrast window: lower = finer line work
  --thresh  how far above the local mean a pixel must be to print
  --fill    0..1, how much of the broad light areas print as solid cream (vs. pure line work)
  --mode drawing  for line drawings/engravings: paper prints cream, lines cut to the ground colour
"""
import argparse

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, median_filter

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("out")
ap.add_argument("--crop", default=None)
ap.add_argument("--width", type=int, default=2400)
ap.add_argument("--detail", type=float, default=18)
ap.add_argument("--thresh", type=float, default=0.02)
ap.add_argument("--fill", type=float, default=0.55)
ap.add_argument("--ink", default="EFE3C8")
ap.add_argument("--mode", default="photo", choices=["photo", "drawing"])
a = ap.parse_args()

im = Image.open(a.src).convert("RGB")
if a.crop:
    im = im.crop(tuple(int(v) for v in a.crop.split(",")))
h = round(im.height * a.width / im.width)
im = im.resize((a.width, h), Image.LANCZOS)
g = np.asarray(im.convert("L"), dtype=np.float32) / 255.0
g = (g - np.percentile(g, 1)) / max(1e-3, np.percentile(g, 99) - np.percentile(g, 1))
g = g.clip(0, 1)

if a.mode == "drawing":
    # a line drawing/engraving: the paper prints cream, the drawn lines cut through to the ground colour
    g = gaussian_filter(g, 0.7)
    paper = g > a.thresh if a.thresh > 0.2 else g > 0.55
    r, gg, b = (int(a.ink[i:i + 2], 16) for i in (0, 2, 4))
    alpha = np.clip((gaussian_filter(paper.astype(np.float32), 0.6) - 0.3) * 2.5, 0, 1)
    rgba = np.zeros((h, a.width, 4), np.uint8)
    rgba[..., 0], rgba[..., 1], rgba[..., 2] = r, gg, b
    rgba[..., 3] = (alpha * 255).astype(np.uint8)
    Image.fromarray(rgba).save(a.out, optimize=True)
    print(a.out, a.width, h, f"paper {alpha.mean():.2f}")
    raise SystemExit
# 1) knock out stone grain and camera noise so only carved forms survive
g = median_filter(g, size=5)
g = gaussian_filter(g, 1.6)
# 2) carved line work: where the surface is lit relative to its neighbourhood (coarse, clean strokes)
local = gaussian_filter(g, a.detail)
hp = g - local
lines = hp > a.thresh
# 3) broad lit planes print solid (the parts of a lino block left standing)
broad = g > np.quantile(g, 1 - a.fill)
ink = lines | broad
# 4) a dimmer second ink for the mid-tones (reads as a printed tint, like the reference cut-outs)
mid = (~ink) & (g > np.quantile(g, 1 - a.fill - 0.22))

def clean(m, min_px):
    from scipy.ndimage import binary_closing, binary_opening, label
    m = binary_opening(binary_closing(m, iterations=1), iterations=1)
    lab, n = label(m)
    if n:
        sizes = np.bincount(lab.ravel())
        keep = sizes >= min_px
        keep[0] = False
        m = keep[lab]
    return m

px = (a.width / 1800) ** 2
ink = clean(ink, int(60 * px))
mid = clean(mid, int(160 * px))
alpha = gaussian_filter(ink.astype(np.float32), 0.8)
alpha = np.clip((alpha - 0.35) * 3.2, 0, 1)
alpha = np.maximum(alpha, gaussian_filter(mid.astype(np.float32), 1.0) * 0.32)
r, gg, b = (int(a.ink[i:i + 2], 16) for i in (0, 2, 4))
rgba = np.zeros((h, a.width, 4), np.uint8)
rgba[..., 0], rgba[..., 1], rgba[..., 2] = r, gg, b
rgba[..., 3] = (alpha * 255).astype(np.uint8)
Image.fromarray(rgba).save(a.out, optimize=True)
print(a.out, a.width, h, f"ink {alpha.mean():.2f}")
