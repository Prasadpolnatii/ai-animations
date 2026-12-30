"""Puts the layers of the town together: what the camera sees from the one right point goes on every card where it is seen; what lies behind a nearer card is taken from the picture without it.    python3 scripts/bake.py DIR OUT"""
import pathlib, sys, cv2, numpy as np
d, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); TOP = 24
def photo(n):
    b = (d / f"p{n}.bin").read_bytes(); w, h = np.frombuffer(b[:8], "<i4"); return ((np.frombuffer(b[8:], "<u2").reshape(h, w, 3).astype(np.float32) / 65535) ** 2 * TOP)
P = {n: photo(n) for n in (9, 2, 1, 0)}; H, W = P[9].shape[:2]; k = W / 1872; blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s * k)
M = {m: cv2.imread(str(d / f"m{m}.jpg"), 0).astype(np.float32) / 255 for m in range(1, 6)}
# the moon: a disc of card
y, x = np.mgrid[0:H, 0:W]; th = np.tan(np.radians(29)) * 1.3; dx, dy = (x + .5) / W * 2 - 1, 1 - (y + .5) / H * 2; moon = np.array([-.200, .262, -1]); moon /= np.linalg.norm(moon); v = np.stack([dx * th * W / H, dy * th, -np.ones_like(dx)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); M[6] = (np.arccos(np.clip(v @ moon, -1, 1)) < .0250).astype(np.float32)
cut = {m: np.clip((blur(M[m], 4.5) - .13) / .10 * .5 + .5 - .25, 0, 1) if m != 6 else np.clip((blur(M[m], 1.2)), 0, 1) for m in M}      # scissors leave a little edge and do not follow every needle
for m in (1, 2, 5):                                                             # no crumbs: small pieces that hang on nothing go into the waste paper basket
    n, lab, st, _ = cv2.connectedComponentsWithStats((cut[m] > .35).astype(np.uint8), connectivity=8); small = np.isin(lab, [i for i in range(1, n) if st[i, 4] < 5200 * k * k]); cut[m] = np.where(cv2.dilate(small.astype(np.uint8), np.ones((9, 9))) > 0, 0, cut[m]).astype(np.float32)
cover = lambda ms: np.clip(blur(np.max([(cut[m] > .3).astype(np.float32) for m in ms], 0), 5) * 4, 0, 1)[..., None]
near = cover((3, 4, 5)); mid = cover((2, 3, 4, 5)); far = cover((1, 2, 3, 4, 5, 6))
T = {"all": P[9], "house": P[9] * (1 - near) + P[2] * near, "trees": P[9] * (1 - mid) + P[1] * mid, "back": P[9] * (1 - far) + P[0] * far}; rng = np.random.default_rng(3)
for n, a in T.items(): c = np.cbrt(np.clip(a / 8, 0, 1)) * 255 + rng.random(a.shape, np.float32) - .5; cv2.imwrite(str(out / f"{n}.jpg"), cv2.cvtColor(np.clip(np.round(c), 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 95, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
for m, n in ((1, "trees"), (2, "house"), (3, "sign"), (4, "lamp"), (5, "firs"), (6, "moon")): cv2.imwrite(str(out / f"cut-{n}.png"), cv2.resize((cut[m] * 255).astype(np.uint8), (W // 2, H // 2), interpolation=cv2.INTER_AREA))
print({f.name: round(f.stat().st_size / 1e6, 2) for f in sorted(out.iterdir())})
