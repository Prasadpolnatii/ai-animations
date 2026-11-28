"""Cut the 12 apostle stickers out of the 4x3 sticker sheet into transparent PNGs.

    python scripts/cut_stickers.py sheet.png        # needs numpy, scipy, pillow

The sheet's background is near-white and every sticker's white outline ends in a thin grey edge.
Background = a flood fill from the border that the grey edge stops. Stickers that touch are
separated by cutting the sheet into its 4x3 cells along the lines that cross the least material. Edges are feathered ~1 px. Stickers are named
by grid position (left to right, top to bottom), matching the prompt order.
"""

import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

NAMES = [
    "peter", "andrew", "james-zebedee", "john",
    "philip", "bartholomew", "thaddeus", "simon",
    "matthias", "thomas", "matthew", "james-alphaeus",
]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "stickers")


def main(sheet: str) -> None:
    rgb = np.asarray(Image.open(sheet).convert("RGB"))
    h, w = rgb.shape[:2]
    lo = rgb.min(axis=2)
    open_white = lo >= 250  # background and white outline; the grey edge (< 250) is a wall
    labels, _ = ndimage.label(open_white)
    border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    background = np.isin(labels, border[border > 0])
    fg = ndimage.binary_opening(ndimage.binary_fill_holes(~background), iterations=2)
    art = lo < 200  # the illustration itself (everything darker than the white outline)

    # Neighbouring stickers touch at small points, so cut the sheet into its 4x3 cells along the
    # lines (near the expected grid lines) that cross the least sticker material.
    def valley(profile: np.ndarray, centre: float, span: int = 70) -> int:
        a, b = int(centre - span), int(centre + span)
        return a + int(np.argmin(profile[a:b]))

    rows = [0] + [valley(fg.sum(axis=1), h * r / 3) for r in (1, 2)] + [h]
    cells = []
    for r in range(3):
        band = fg[rows[r] : rows[r + 1]]
        cols = [0] + [valley(band.sum(axis=0), w * c / 4) for c in (1, 2, 3)] + [w]
        cells += [(rows[r], rows[r + 1], cols[c], cols[c + 1]) for c in range(4)]
    region = np.zeros((h, w), np.int16)
    for k, (y0, y1, x0, x1) in enumerate(cells):
        region[y0:y1, x0:x1] = k + 1

    os.makedirs(OUT, exist_ok=True)
    for k, name in enumerate(NAMES):
        cell = region == k + 1
        m = cell & fg
        # Where the fill leaked through a faint gap in the grey edge, the white outline went with
        # it: rebuild it as a band around the artwork (inside this sticker's cell only).
        art_here = ndimage.binary_opening(art & cell, iterations=1)
        m = ndimage.binary_fill_holes(m | (ndimage.binary_dilation(art_here, iterations=9) & cell))
        m = ndimage.binary_opening(m, iterations=1)
        lab, n = ndimage.label(m)
        if n > 1:
            sizes = ndimage.sum(m, lab, range(1, n + 1))
            m = lab == (int(np.argmax(sizes)) + 1)  # the sticker itself; slivers of a neighbour are dropped
        ys, xs = np.where(m)
        y0, y1 = max(0, ys.min() - 3), min(h, ys.max() + 4)
        x0, x1 = max(0, xs.min() - 3), min(w, xs.max() + 4)
        alpha = ndimage.gaussian_filter(m[y0:y1, x0:x1].astype(np.float32), 0.8)
        alpha = np.clip((alpha - 0.15) / 0.7, 0, 1)
        rgba = np.dstack([rgb[y0:y1, x0:x1], (alpha * 255).astype(np.uint8)])
        Image.fromarray(rgba, "RGBA").save(os.path.join(OUT, f"{name}.png"), optimize=True)
        print(f"{name:15s} {x1 - x0}x{y1 - y0}")


if __name__ == "__main__":
    main(sys.argv[1])
