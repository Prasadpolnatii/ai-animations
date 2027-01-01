"""Where the sea is, seen from space: a mask with soft coasts (R) and how far the next coast is (G: 0 at the coast, 1 from 60 km), made from the heights of the map.

    python assets/seas.py        # -> assets/land/wide-sea.png, assets/land/far-sea.png
"""
import pathlib
import cv2, numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter, label

LAND = pathlib.Path(__file__).resolve().parent / "land"
for name, metres, least in (("wide", 300000, 60000), ("far", 2200000, 12000)):
    h = cv2.imread(str(LAND / f"{name}-h.png"), -1); values, n = np.unique(h, return_counts=True); flat = values[n.argmax()]                     # the height that most points have is the level of the sea
    some, k = label(h == flat); size = np.bincount(some.ravel()); size[0] = 0; sea = (size >= least)[some]; sea = cv2.morphologyEx(sea.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0
    step = metres / h.shape[1]; away = np.clip(edt(sea) * step / 60000, 0, 1); soft = gaussian_filter(sea.astype(np.float32), .7); out = np.stack([np.zeros_like(soft), away, soft], -1); cv2.imwrite(str(LAND / f"{name}-sea.png"), (out * 255 + .5).astype(np.uint8)); print(name, "level", flat, "sea", round(float(sea.mean()), 3), "metres a point", round(step))
