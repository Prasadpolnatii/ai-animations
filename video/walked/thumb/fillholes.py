"""Fill pin-holes inside a cut-out so the outline does not draw round them.  Usage: fillholes.py IN.png OUT.png"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes, label
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).copy(); solid = a[..., 3] > 200; holes = binary_fill_holes(solid) & ~solid; l, n = label(holes)
for i in range(1, n + 1):
    m = l == i
    if m.sum() < a.shape[0] * a.shape[1] * .004: a[m] = [14, 16, 34, 255]
Image.fromarray(a).save(sys.argv[2]); print('holes', n)
