"""Make the soft cloud layers the opening dive flies through (public/clouds/cloud-<n>.png).

    python scripts/make_clouds.py        # needs numpy, scipy, pillow

Each layer is fractal noise (several octaves of smooth random fields) turned into white cloud
with a soft edge and slightly grey-blue undersides, so the layers read as sunlit cumulus seen from
above. Rendered at 720x1280 (they are shown scaled up and partly blurred, so more is wasted).
Deterministic: fixed seeds.
"""

import os

import numpy as np
from PIL import Image
from scipy import ndimage

W, H = 720, 1280
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "clouds")


M = 48  # generated with a margin and cropped, so no edge artefacts from the interpolation


def fractal(seed: int, base: int = 5, octaves: int = 6, persistence: float = 0.55) -> np.ndarray:
    rng = np.random.default_rng(seed)
    hh, ww = H + 2 * M, W + 2 * M
    total = np.zeros((hh, ww))
    amp, norm = 1.0, 0.0
    for o in range(octaves):
        cells = base * 2**o
        grid = rng.random((cells * hh // ww + 4, cells + 4))
        up = ndimage.zoom(grid, (hh / (grid.shape[0] - 4), ww / (grid.shape[1] - 4)), order=3, mode="mirror")
        total += amp * up[:hh, :ww]
        norm += amp
        amp *= persistence
    total = total[M : M + H, M : M + W] / norm
    return (total - total.min()) / (total.max() - total.min())


# (seed, coverage threshold, softness): nearer layers are denser and puffier
LAYERS = [(11, 0.36, 0.22), (23, 0.47, 0.22), (37, 0.53, 0.18)]


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for i, (seed, threshold, soft) in enumerate(LAYERS, 1):
        n = fractal(seed)
        alpha = np.clip((n - threshold) / soft, 0, 1)
        alpha = alpha * alpha * (3 - 2 * alpha)  # smoothstep: soft, billowy edges
        # Volume: thicker cloud is brighter; light from the top-left leaves cooler grey-blue
        # undersides (a blurred, shifted copy of the noise as a cheap height map).
        height = ndimage.gaussian_filter(n, 6)
        lit = np.clip(0.55 + 6.0 * (height - np.roll(np.roll(height, 7, axis=0), 5, axis=1)), 0, 1)
        shade = np.clip(0.35 * lit + 0.65 * np.clip((n - threshold) / (soft * 2.5), 0, 1), 0, 1)
        r = 178 + 77 * shade
        g = 190 + 65 * shade
        b = 210 + 45 * shade
        rgba = np.dstack([r, g, b, 255 * alpha]).astype(np.uint8)
        path = os.path.join(OUT, f"cloud-{i}.png")
        Image.fromarray(rgba, "RGBA").save(path, optimize=True)
        print(f"{path}  coverage {alpha.mean():.2f}")


if __name__ == "__main__":
    main()
