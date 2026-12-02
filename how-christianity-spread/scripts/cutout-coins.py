# Cut museum coin photos out of their white backgrounds (public/evidence/*.jpg -> *.png with alpha),
# so the coins sit in the evidence room's dark space. Background = near-white and low saturation;
# the mask is filled, cleaned (largest blobs kept), eroded 2 px and feathered.
# usage: python3 scripts/cutout-coins.py [--dark] public/evidence/a.jpg [b.jpg ...]
#   --dark: the object was shot on black (e.g. Yale's wall-painting fragments), not white
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

dark = "--dark" in sys.argv
for path in [a for a in sys.argv[1:] if a != "--dark"]:
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    mx, mn = a.max(2), a.min(2)
    bg = (mx < 28) if dark else ((mn > 200) & ((mx - mn) < 40))
    fg = ndimage.binary_fill_holes(~bg)
    lab, n = ndimage.label(fg)
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s > 0.05 * fg.size]
    fg = np.isin(lab, keep)
    fg = ndimage.binary_opening(fg, iterations=2)
    fg = ndimage.binary_erosion(fg, iterations=2)
    alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4))
    out = im.copy()
    out.putalpha(alpha)
    dest = path.rsplit(".", 1)[0] + ".png"
    out.save(dest)
    print(dest, im.size, len(keep), "pieces")
