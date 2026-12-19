"""Remove the baked-in (moving) sparkle: track it from its frame-0 spot with a
local multi-scale NCC search, fit its opacity per frame, and invert the blend.

usage: python -I unwm2.py <alpha.npy> <in.mp4> <out.mp4> <log.json>
"""
import json, subprocess, sys
import numpy as np
from scipy.ndimage import uniform_filter, zoom
from scipy.signal import fftconvolve

W_, H_ = 1280, 720
a0 = np.load(sys.argv[1]); ys, xs = np.nonzero(a0); a0 = a0[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
a0 = a0 / a0.max()                      # unit-opacity shape; opacity is fitted
SCALES = [0.85, 0.92, 1.0, 1.08, 1.16, 1.25, 1.35]
SH = {s: np.clip(zoom(a0, s, order=1), 0, 1) for s in SCALES}
TN = {}
for s, t in SH.items():
    t = t - t.mean(); TN[s] = t / np.linalg.norm(t)
WIN = 18


def frames(p):
    pr = subprocess.Popen(["ffmpeg", "-v", "error", "-i", p, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    while True:
        b = pr.stdout.read(W_ * H_ * 3)
        if len(b) < W_ * H_ * 3:
            break
        yield np.frombuffer(b, np.uint8).reshape(H_, W_, 3)


def hp(g):
    return g - uniform_filter(g, 41)


def search(gray, cx, cy, scales):
    best = (-1, cx, cy, 1.0)
    for s in scales:
        T = TN[s]; th, tw = T.shape
        x0, y0 = max(0, cx - WIN - tw // 2), max(0, cy - WIN - th // 2)
        x1, y1 = min(W_, cx + WIN + tw // 2 + tw), min(H_, cy + WIN + th // 2 + th)
        R = hp(gray[y0:y1, x0:x1])
        if R.shape[0] < th or R.shape[1] < tw:
            continue
        num = fftconvolve(R, T[::-1, ::-1], mode="valid")
        den = np.sqrt(np.maximum(fftconvolve(R ** 2, np.ones_like(T), mode="valid"), 0)) + 1e-6
        c = num / den
        y, x = np.unravel_index(c.argmax(), c.shape)
        if c[y, x] > best[0]:
            best = (float(c[y, x]), x0 + x + tw // 2, y0 + y + th // 2, s)
    return best


def unblend(f, cx, cy, s):
    A = SH[s]; th, tw = A.shape
    x0, y0 = cx - tw // 2, cy - th // 2
    if x0 < 0 or y0 < 0 or x0 + tw > W_ or y0 + th > H_:
        return f, 0.0
    reg = f[y0:y0 + th, x0:x0 + tw].astype(np.float64)
    best = (np.inf, 0.0, reg)
    for k in np.linspace(0, 0.6, 31):            # fitted opacity
        a = (k * A)[..., None]
        b = (reg - a * 255) / (1 - a)
        e = np.abs(hp(b.mean(2))).sum()          # the right k leaves no sparkle edge
        if e < best[0]:
            best = (e, k, b)
    f = f.copy()
    f[y0:y0 + th, x0:x0 + tw] = np.clip(np.round(best[2]), 0, 255).astype(np.uint8)
    return f, best[1]


src, dst, logp = sys.argv[2:5]
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W_}x{H_}", "-r", "24",
                        "-i", "-", "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p", dst],
                       stdin=subprocess.PIPE)
cx, cy, sc, active, misses, log = 1160, 600, 1.0, True, 0, []
for i, f in enumerate(frames(src)):
    if active:
        g = f.mean(2)
        near = [s for s in SCALES if abs(s - sc) <= 0.09] if i else [0.92, 1.0, 1.08]
        score, x, y, s = search(g, cx, cy, near)
        if score > 0.5:
            cx, cy, sc, misses = x, y, s, 0
            f, k = unblend(f, cx, cy, sc)
            log.append([i, round(score, 2), cx, cy, s, round(k, 2)])
        else:
            misses += 1
            if misses > 8:
                active = False
    enc.stdin.write(f.tobytes())
enc.stdin.close(); enc.wait()
json.dump(log, open(logp, "w"), default=int)
print(src.split("/")[-1], "tracked frames:", len(log), "last:", log[-1] if log else None)
