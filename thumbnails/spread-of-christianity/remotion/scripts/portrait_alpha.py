"""Cuts the portrait out of its near-black background (keyed on warm luminance).

The subject is lit warm and the backdrop is a cold near-black (R,G <= 3), so the red and
green channels separate them cleanly. The solid core is hole-filled; the edges (hair
strands, rim light) keep a soft luminance-based alpha so they blend into the map.

    python3 scripts/portrait_alpha.py <in.png> public/portrait.png
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

rgb = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.float32)
v = np.maximum(rgb[..., 0], rgb[..., 1])
core = v > 26
core = ndi.binary_opening(core, iterations=2)
# Dark beard and hair shadows touch the background through loose strands, so hole
# filling alone leaks. The silhouette is simple (head and shoulders entering from the
# right and bottom), so call everything right of the subject's left edge on each row,
# and below its top edge in each column, solid.
core = ndi.binary_closing(np.pad(core, 8, mode='edge'), iterations=6)[8:-8, 8:-8]
lab, n = ndi.label(core)
sizes = ndi.sum(core, lab, range(1, n + 1))
core = lab == (1 + int(np.argmax(sizes)))
h, w = core.shape
cols = np.arange(w); rows = np.arange(h)
left = np.where(core.any(1), np.argmax(core, 1), w)
top = np.where(core.any(0), np.argmax(core, 0), h)
left = ndi.maximum_filter1d(left, 9)       # ignore single stray strands
top = ndi.maximum_filter1d(top, 9)
left[-8:] = left[-9]                       # morphology frays the last rows
crown = int(np.argmin(top))                 # right of the crown, hair fills to the frame edge
top[crown:] = top[crown]
core = (cols[None, :] >= left[:, None]) & (rows[:, None] >= top[None, :])
solid = ndi.gaussian_filter(ndi.binary_erosion(core, iterations=3, border_value=1).astype(np.float32), 2.0)
soft = np.clip((v - 5) / 34, 0, 1) ** 0.9
alpha = np.maximum(solid, soft)
out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
Image.fromarray(out, "RGBA").save(sys.argv[2], optimize=True)
print("wrote", sys.argv[2], "coverage", alpha.mean().round(3))
