"""Second pass: find any remaining sparkle (any size 0.45-1.4x, anywhere in the
lower-right of frame), track it, refine position/scale to sub-pixel, fit
opacity and invert the blend.

usage: python -I unwm3.py <alpha.npy> <in.mp4> <out.mp4>
"""
import subprocess, sys
import numpy as np
from scipy.ndimage import shift as nshift, uniform_filter, zoom
from scipy.signal import fftconvolve

W_, H_ = 1280, 720
a0 = np.load(sys.argv[1]); ys, xs = np.nonzero(a0); a0 = a0[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
a0 = np.pad(a0 / a0.max(), 3)
GSCALES = [0.45, 0.52, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.22, 1.35]
_shape = {}


def shape(s, dx=0.0, dy=0.0):
    key = (round(s, 3), round(dx, 2), round(dy, 2))
    if key not in _shape:
        t = np.clip(zoom(a0, s, order=1), 0, 1)
        if dx or dy:
            t = np.clip(nshift(t, (dy, dx), order=1), 0, 1)
        _shape[key] = t
    return _shape[key]


def tn(s):
    t = shape(s); t = t - t.mean(); return t / np.linalg.norm(t)


TN = {s: tn(s) for s in GSCALES}


def hp(g):
    return g - uniform_filter(g, 31)


def ncc(R, T):
    num = fftconvolve(R, T[::-1, ::-1], mode="valid")
    den = np.sqrt(np.maximum(fftconvolve(R ** 2, np.ones_like(T), mode="valid"), 0)) + 1e-6
    return num / den


def search(g, box, scales):
    x0, y0, x1, y1 = box
    R = hp(g[y0:y1, x0:x1])
    best = (-1, 0, 0, 1.0)
    for s in scales:
        T = TN[s]; th, tw = T.shape
        if R.shape[0] < th or R.shape[1] < tw:
            continue
        c = ncc(R, T); y, x = np.unravel_index(c.argmax(), c.shape)
        if c[y, x] > best[0]:
            best = (float(c[y, x]), x0 + x + tw / 2, y0 + y + th / 2, s)
    return best


def unblend_at(f, cx, cy, s, dx, dy):
    A = shape(s, dx, dy); th, tw = A.shape
    x0, y0 = int(round(cx - tw / 2)), int(round(cy - th / 2))
    if x0 < 0 or y0 < 0 or x0 + tw > W_ or y0 + th > H_:
        return None
    reg = f[y0:y0 + th, x0:x0 + tw].astype(np.float64)
    ks = np.linspace(0, 0.6, 25)[:, None, None, None]
    a = ks * A[None, ..., None]
    b = (reg[None] - a * 255) / (1 - a)
    e = np.abs(np.stack([hp(x.mean(2)) for x in b])).sum((1, 2))
    i = int(e.argmin())
    return e[i], float(ks[i, 0, 0, 0]), b[i], (x0, y0), e[i] / max(e[0], 1e-6)


def remove(f, cx, cy, s):
    best = None
    for ds in (-0.04, 0, 0.04):
        for dx in (-0.75, -0.25, 0.25, 0.75):
            for dy in (-0.75, -0.25, 0.25, 0.75):
                r = unblend_at(f, cx, cy, max(0.4, s + ds), dx, dy)
                if r and (best is None or r[0] < best[0]):
                    best = r
    # A real overlay: plausible opacity, and undoing it removes most of the edge energy.
    if best is None or not (0.1 <= best[1] <= 0.5) or best[4] > 0.5:
        return f, 0.0
    _, k, b, (x0, y0), _ = best
    f = f.copy(); th, tw = b.shape[:2]
    f[y0:y0 + th, x0:x0 + tw] = np.clip(np.round(b), 0, 255).astype(np.uint8)
    return f, k


def frames(p):
    pr = subprocess.Popen(["ffmpeg", "-v", "error", "-i", p, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    while True:
        b = pr.stdout.read(W_ * H_ * 3)
        if len(b) < W_ * H_ * 3:
            break
        yield np.frombuffer(b, np.uint8).reshape(H_, W_, 3)


src, dst = sys.argv[2:4]
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W_}x{H_}", "-r", "24",
                        "-i", "-", "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p", dst],
                       stdin=subprocess.PIPE)
active, cx, cy, sc, misses, n = False, 0, 0, 1.0, 0, 0
for i, f in enumerate(frames(src)):
    g = f.mean(2).astype(np.float64)
    if active:
        near = [s for s in GSCALES if abs(s - sc) <= 0.13]
        box = (max(0, int(cx - 60)), max(0, int(cy - 60)), min(W_, int(cx + 60)), min(H_, int(cy + 60)))
        score, x, y, s = search(g, box, near)
        if score > 0.5:
            cx, cy, sc, misses = x, y, s, 0
        else:
            misses += 1
            active = misses <= 6
    else:
        score, x, y, s = search(g, (700, 330, W_, H_), GSCALES)
        if score > 0.75:
            active, cx, cy, sc, misses = True, x, y, s, 0
    if active and misses == 0:
        f, k = remove(f, cx, cy, sc)
        n += k > 0
    enc.stdin.write(f.tobytes())
enc.stdin.close(); enc.wait()
print(src.split("/")[-1], "frames cleaned:", n)
