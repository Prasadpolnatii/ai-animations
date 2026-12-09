"""Prepare Reconstruction scene plates for the film: a top-left-anchored overscan crop.

The generator stamps a small mark in the bottom-right corner (its right edge ~3.6–5.3 % in from the right,
~6–9 % up from the bottom). A centred 1.04x overscan only removes 2 % per side, so instead each plate is
cropped from its top-left by 1/1.0625 (2720x1530 -> 2560x1440, still 16:9). The mark falls fully outside the
image, so no camera move can ever bring it back into frame. Every plate is still tagged RECONSTRUCTION on screen.

usage (from video/): python3 tools/prep_plates.py SRC_DIR   (writes public/img/v2/scenes/<same name>.jpg)
"""
import glob
import os
import sys

from PIL import Image

SRC = sys.argv[1]
OUT = "public/img/v2/scenes"
K = 1.0625
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob(os.path.join(SRC, "S*.jpg")) + glob.glob(os.path.join(SRC, "S*.png"))):
    im = Image.open(f).convert("RGB")
    w, h = im.size
    cw, ch = round(w / K), round(h / K)
    out = im.crop((0, 0, cw, ch))
    name = os.path.splitext(os.path.basename(f))[0] + ".jpg"
    out.save(os.path.join(OUT, name), quality=93, optimize=True)
    print(name, (w, h), "->", out.size)
