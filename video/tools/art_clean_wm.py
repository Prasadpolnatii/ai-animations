"""Clean ChatGPT cut-out PNGs (real alpha) for a reel: remove the generator's small sparkle watermark in the
bottom-right, trim to the subject, fit within MAX px, write public/cast/<name>.png and update src/cast-manifest.json.

Watermark rule: alpha components (alpha > 40, so a faint glow cannot bridge them to the subject) whose bounding box
sits in the right 30 % and bottom 45 % of the image and whose area is < 3 % of the largest component are erased
(dilated by 6 px). Full-frame pictures (no alpha) are copied as they are (covers: inpaint the star separately).

Usage: /home/user/tools/tts-venv/bin/python tools/art_clean_wm.py <src_dir> [--max 1400]   (run from video/)
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("--max", type=int, default=1400)
a = ap.parse_args()
man_path = Path("src/cast-manifest.json")
man = json.loads(man_path.read_text())
out_dir = Path("public/cast")
for f in sorted(Path(a.src).glob("*.png")):
    im = Image.open(f)
    name = f.stem
    if im.mode != "RGBA" or np.array(im.getchannel("A")).min() == 255:
        print(f"  {name}: full frame, skipped (cover)")
        continue
    x = np.array(im)
    al = x[..., 3]
    H, W = al.shape
    lab, n = ndimage.label(al > 40)
    sizes = ndimage.sum(np.ones_like(al), lab, range(1, n + 1)) if n else []
    big = max(sizes) if n else 0
    removed = 0
    for i, sl in enumerate(ndimage.find_objects(lab)):
        if sl is None:
            continue
        y0, x0 = sl[0].start, sl[1].start
        if x0 > W * 0.70 and y0 > H * 0.55 and sizes[i] < 0.03 * big:
            m = ndimage.binary_dilation(lab == i + 1, iterations=6)
            x[m, 3] = 0
            removed += 1
    al = x[..., 3]
    ys, xs = np.where(al > 8)
    pad = 6
    box = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(W, xs.max() + pad + 1), min(H, ys.max() + pad + 1))
    out = Image.fromarray(x).crop(box)
    s = min(1.0, a.max / max(out.size))
    if s < 1:
        out = out.resize((round(out.width * s), round(out.height * s)), Image.LANCZOS)
    out.save(out_dir / f"{name}.png", optimize=True)
    man[name] = [out.width, out.height]
    print(f"  {name}: {removed} watermark speck(s) removed, {W}x{H} -> {out.width}x{out.height}")
man_path.write_text(json.dumps(dict(sorted(man.items())), indent=1) + "\n")
