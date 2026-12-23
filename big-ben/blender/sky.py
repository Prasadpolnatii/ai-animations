"""The night sky behind shots 2 and 6: low cloud lit orange from the city, blue higher up.

    python blender/sky.py     # -> public/plates/sky.jpg  (no Blender needed)
"""
import pathlib

import numpy as np
from PIL import Image
from scipy.ndimage import zoom

W, H = 1400, 2400
rng = np.random.default_rng(37)


def cloud(seed_w, seed_h, octaves=6):
    out = np.zeros((H, W))
    for o in range(octaves):
        w, h = seed_w * 2**o, seed_h * 2**o
        g = rng.random((h + 3, w + 3))
        z = zoom(g, (H / h * 1.0, W / w * 1.0), order=3)[:H, :W]
        out += z * 0.55**o
    return (out - out.min()) / (out.max() - out.min())


c = cloud(3, 9)
d = cloud(2, 7)
m = np.clip((c * 0.65 + d * 0.35 - 0.38) / 0.34, 0, 1)
m = m * m * (3 - 2 * m)
y = np.linspace(0, 1, H)[:, None]
base = np.stack([0.018 + 0.030 * y, 0.030 + 0.036 * y, 0.066 + 0.040 * y], -1) * np.ones((H, W, 1))
lit = np.stack([0.060 + 0.32 * y**2.2, 0.070 + 0.17 * y**2.2, 0.105 + 0.075 * y**2.2], -1)
img = base * (1 - m[..., None]) + lit * m[..., None]
img = np.clip(img + rng.normal(0, 0.004, img.shape), 0, 1)
out = pathlib.Path(__file__).resolve().parent.parent / "public" / "plates"
out.mkdir(parents=True, exist_ok=True)
Image.fromarray((img * 255).astype(np.uint8)).save(out / "sky.jpg", quality=92)
