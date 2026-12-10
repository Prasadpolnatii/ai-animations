"""Generate an aged-parchment texture (1080x1920) procedurally — no external assets.

Usage: python paper.py <out.jpg>
"""
import sys

import cv2
import numpy as np

W, H = 1080, 1920
rng = np.random.default_rng(3)


def noise(scale):
    g = rng.random((H // scale + 2, W // scale + 2)).astype(np.float32)
    return cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)


n = noise(160) * 0.45 + noise(60) * 0.3 + noise(18) * 0.15 + noise(4) * 0.1
n = (n - n.min()) / (n.max() - n.min())
# fibres
fib = np.zeros((H, W), np.float32)
for _ in range(900):
    x, y = rng.integers(0, W), rng.integers(0, H)
    ang = rng.random() * np.pi
    ln = rng.integers(20, 90)
    cv2.line(fib, (int(x), int(y)), (int(x + np.cos(ang) * ln), int(y + np.sin(ang) * ln)), float(rng.random() * 0.6), 1)
fib = cv2.GaussianBlur(fib, (0, 0), 1.2)
# stains
st = np.zeros((H, W), np.float32)
for _ in range(14):
    cv2.circle(st, (int(rng.integers(0, W)), int(rng.integers(0, H))), int(rng.integers(60, 260)), float(rng.random() * 0.8 + 0.2), -1)
st = cv2.GaussianBlur(st, (0, 0), 60)
# burnt / darkened edges
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
d = np.minimum.reduce([xx, W - xx, yy, H - yy]) / 260
edge = np.clip(1 - d, 0, 1) ** 1.6

shade = 1 - 0.16 * n - 0.10 * fib - 0.10 * st - 0.45 * edge
base = np.array([168, 214, 238], np.float32)  # BGR warm parchment
img = base[None, None, :] * shade[..., None]
img[..., 2] += 6 * edge  # slightly warmer/redder edges
cv2.imwrite(sys.argv[1], np.clip(img, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
print("ok")
