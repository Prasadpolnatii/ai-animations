"""Trace the Sea of Galilee, the Dead Sea and the Jordan from our satellite texture, so the shoreline
glow and the region borders sit exactly on the water we show.

    ~/.shorts-skill/bin/python -I scripts/build-water.py   -> src/water.json

Lakes: the deep-blue water pixels (the Dead Sea's northern basin; its southern basin is evaporation
ponds today, green in the picture), outlined and lightly smoothed. The Jordan: per pixel row, the
darkest, greenest pixel (the river's line of trees) inside a narrow corridor around a rough path,
then smoothed.
"""
import json
import os

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = cv2.imread(os.path.join(ROOT, "public/textures/earth-levant-240.jpg")).astype(np.float32)
P = 240  # px per degree; the crop's top-left is 28 E, 35 N


def px(lon, lat):
    return (lon - 28) * P, (35 - lat) * P


def ll(x, y):
    return [round(28 + x / P, 4), round(35 - y / P, 4)]


B, G, R = im[..., 0], im[..., 1], im[..., 2]
water = ((B > R + 25) & (B > G + 5) & (B > 60)).astype(np.uint8)


def smooth_ring(c, k):
    cc = np.vstack([c[-k:], c, c[:k]])
    return np.array([cc[i : i + 2 * k + 1].mean(0) for i in range(len(c))])


lakes = {}
for name, (l0, l1, a0, a1) in {"Sea of Galilee": (35.45, 35.7, 32.65, 32.95), "Dead Sea": (35.3, 35.65, 31.3, 31.85)}.items():
    x0, y0 = map(int, px(l0, a1))
    x1, y1 = map(int, px(l1, a0))
    m = np.zeros_like(water)
    m[y0:y1, x0:x1] = water[y0:y1, x0:x1]
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = smooth_ring(max(cs, key=cv2.contourArea)[:, 0, :].astype(np.float32), 5)
    pts = [ll(x + 0.5, y + 0.5) for x, y in c[::2]]
    lakes[name] = pts + [pts[0]]

rough = [(35.572, 32.705), (35.585, 32.55), (35.58, 32.4), (35.565, 32.25), (35.545, 32.1), (35.545, 31.95), (35.535, 31.84), (35.535, 31.775)]
ry = np.array([px(*p)[1] for p in rough])
rx = np.array([px(*p)[0] for p in rough])
score = (R + G + B) / 3 - 1.5 * (G - R)
path = []
for y in range(int(ry[0]), int(ry[-1])):
    cx = np.interp(y, ry, rx)
    a, b = int(cx - 7), int(cx + 8)
    path.append((a + int(np.argmin(score[y, a:b])), y))
path = np.array(path, np.float32)
k = 10
sm = np.array([path[max(0, i - k) : i + k + 1].mean(0) for i in range(len(path))])
jordan = [ll(x + 0.5, y + 0.5) for x, y in sm[::3]]

json.dump({"lakes": lakes, "jordan": jordan}, open(os.path.join(ROOT, "src/water.json"), "w"))
print({n: len(v) for n, v in lakes.items()}, "jordan", len(jordan))
