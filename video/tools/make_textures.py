"""Procedural paper + film-grain textures (no third-party imagery). usage (from video/): python3 tools/make_textures.py"""
import numpy as np
from PIL import Image, ImageFilter
rng = np.random.default_rng(1869)

def norm(a):
    a = a - a.min()
    return a / max(a.max(), 1e-9)

# Paper: soft blotches + fine fibres, light (for multiply). 2400x1600 so it can drift/zoom.
W, H = 2400, 1600
base = np.zeros((H, W))
for s, w in ((400, 0.5), (120, 0.3), (30, 0.2)):
    n = rng.normal(size=(H // s + 2, W // s + 2))
    base += w * np.asarray(Image.fromarray(norm(n) * 255).resize((W, H), Image.BICUBIC), dtype=np.float32) / 255
fib = np.asarray(Image.fromarray((rng.random((H, W)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float32) / 255
streak = np.asarray(Image.fromarray((rng.random((H // 8, W)) * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), dtype=np.float32) / 255
paper = 0.80 + 0.12 * norm(base) + 0.05 * fib + 0.03 * streak
Image.fromarray((paper.clip(0, 1) * 255).astype(np.uint8)).save("public/fx/paper.jpg", quality=88)

# Grain: 4 tiles of fine luminance noise around mid-grey (for overlay blending)
for k in range(4):
    g = rng.normal(0.5, 0.16, size=(540, 960))
    img = Image.fromarray((g.clip(0, 1) * 255).astype(np.uint8)).resize((1920, 1080), Image.BILINEAR)
    img.save(f"public/fx/grain_{k}.jpg", quality=80)
print("textures written")
