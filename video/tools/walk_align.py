"""Register a cut-out walk cycle so it plays without jitter, then size it like the rest of the cast.

Input: public/cast/<raw>_1..N.png (cut by cast_prep.py in "canvas" mode, one frame each).
Each frame is shifted so (a) the lowest foot touches one shared baseline and (b) the torsos (centroid of the
upper 60 % of the figure, which barely moves while walking) line up. All frames go onto one canvas, scaled so a
standing adult would be 1000 px (the walking pair is FACTOR × shorter than standing), and written as
public/cast/<out>_1..N.png with identical sizes in src/cast-manifest.json.

Usage: python tools/walk_align.py <video_dir> walkraw walk 5 [factor=1.03]
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

root, raw, out, n = Path(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4])
FACTOR = float(sys.argv[5]) if len(sys.argv) > 5 else 1.03
cast = root / "public/cast"
frames = [cv2.imread(str(cast / f"{raw}_{i}.png"), cv2.IMREAD_UNCHANGED) for i in range(1, n + 1)]

def drop_specks(im):
    """Remove small detached bits (e.g. a neighbouring frame's staff tip caught by the crop)."""
    a = (im[..., 3] > 25).astype(np.uint8)
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(a, connectivity=8)
    big = stats[1:, cv2.CC_STAT_AREA].max()
    for k in range(1, n):
        if stats[k, cv2.CC_STAT_AREA] < 0.02 * big:
            im[lbl == k, 3] = 0
    return im


frames = [drop_specks(im) for im in frames]
info = []
for im in frames:
    a = im[..., 3] > 25
    ys, xs = np.where(a)
    top, bottom = ys.min(), ys.max()
    upper = a[top: top + int(0.6 * (bottom - top))]
    uy, ux = np.where(upper)
    info.append({"top": top, "bottom": bottom, "cx": ux.mean(), "left": xs.min(), "right": xs.max()})

# shift every frame so its torso centre is at x = 0 and its baseline at y = 0 (in a shared coordinate system)
lefts = [f["left"] - f["cx"] for f in info]
rights = [f["right"] - f["cx"] for f in info]
tops = [f["top"] - f["bottom"] for f in info]
pad = 6
W = int(np.ceil(max(rights) - min(lefts))) + 2 * pad
H = int(np.ceil(-min(tops))) + 2 * pad
ox, oy = -min(lefts) + pad, -min(tops) + pad  # where (torso centre, baseline) lands on the shared canvas

height = np.mean([f["bottom"] - f["top"] for f in info])
scale = 1000 / (height * FACTOR)
size = (round(W * scale), round(H * scale))
mpath = root / "src/cast-manifest.json"
manifest = json.load(open(mpath))
for k in [k for k in manifest if k.startswith(raw + "_")]:
    del manifest[k]
for i, (im, f) in enumerate(zip(frames, info), 1):
    M = np.float32([[1, 0, ox - f["cx"]], [0, 1, oy - f["bottom"]]])
    canvas = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    canvas = cv2.resize(canvas, size, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    cv2.imwrite(str(cast / f"{out}_{i}.png"), canvas)
    manifest[f"{out}_{i}"] = list(size)
    (cast / f"{raw}_{i}.png").unlink()
json.dump(dict(sorted(manifest.items())), open(mpath, "w"), indent=1)
print(f"{n} frames -> {out}_1..{n}.png, {size[0]}x{size[1]} (scale {scale:.3f})")
