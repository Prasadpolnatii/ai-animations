"""Finds broken pictures among the drawn words: now and then the browser fills the boxes of the letters instead of the letters, and a word is a bar of gold.

    python checks/words.py out/1080/words        (numpy, pillow, scipy)        # prints the numbers of the broken pictures; scripts/lay.sh draws them again
"""
import glob
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_cdt


LIMIT = 118        # the letters of the largest titles have strokes of up to 90


def bar(f):
    """The largest square without any dark in it that is completely covered, in thousandths of the picture's width. In a letter that is its stroke; a bar is much thicker."""
    im = Image.open(f).convert("RGBA"); k = max(1, im.width // 540); a = np.asarray(im.reduce(k)).astype(int); m = (a[..., 3] > 245) & (a[..., :3].max(-1) > 120)
    return round(1000 * float(distance_transform_cdt(np.pad(m, 1), "chessboard").max()) * 2 / m.shape[1])


if __name__ == "__main__":
    fs = sorted(glob.glob(sys.argv[1] + "/*.png"))
    with ProcessPoolExecutor(4) as p: bad = [int(re.findall(r"(\d+)\.png", f)[0]) for f, b in zip(fs, p.map(bar, fs, chunksize=40)) if b > LIMIT]
    print(*bad) if "--list" in sys.argv else print(len(fs), "pictures of words, broken:", bad); sys.exit(0 if "--list" in sys.argv else int(bool(bad)))
