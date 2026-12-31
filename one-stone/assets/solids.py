"""Letters as solid bodies with bevelled edges, made from their drawn shapes. Used by column.py (the scroll's own hand) and paper.py (the medieval hand)."""
import struct
import cv2, numpy as np
from shapely.geometry import Polygon

import names


def body(mask, K, left, up, thick, bevel):
    """mask: the letter, K points in a millimetre; left: where its left edge stands (mm, from the middle that is used as the origin), up: height of its upper edge over the writing line. Points, normals, corners in mm."""
    q = np.pad(mask.astype(np.float32), 6); s = 4; q = cv2.GaussianBlur(cv2.resize(q, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC), (0, 0), s * .8); found, _ = cv2.findContours((q > .5).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); paths = []
    for c in found:
        p = c[:, 0].astype(float); n = len(p)
        if n < 24: continue
        f = np.fft.fft(p[:, 0] + 1j * p[:, 1]); k = np.abs(np.fft.fftfreq(n) * n); z = np.fft.ifft(f * np.exp(-(k / (n / (2.6 * s))) ** 2)); g = Polygon(np.column_stack([z.real, z.imag])).simplify(.35 * s / 4)
        r = np.array(g.exterior.coords)[:-1]; paths.append(np.column_stack([left + (r[:, 0] / s - 6 + .5 / s - .5) / K, up - (r[:, 1] / s - 6 + .5 / s - .5) / K])) if len(r) > 3 else None
    ground = Polygon()
    for r in sorted(paths, key=lambda r: -abs(names.area(r))): g = Polygon(r).buffer(0); ground = ground.difference(g) if ground.contains(g.representative_point()) else ground.union(g)
    for b in (bevel, bevel * .75, bevel * .5, bevel * .3, bevel * .15):                                   # the bevel must not fold over itself in a narrow place: the front face has to be the letter, a little smaller
        names.THICK, names.BEVEL = thick, b; P, N, I = names.solid(paths); t = P[I]; a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; front, want = a[N[I[:, 0], 2] > .9].sum(), ground.buffer(-b, join_style=2).area
        if abs(front - want) < .03 * ground.area: return P, N, I
    print("no bevel fits, area", front, want); return P, N, I


def edges(b, reach, tile=512, m=24, s=4):
    """How far every point is from the edge of the ink: 128 = on the edge, `reach` points = 127 steps. The edge is found between the points (the mask is softened and drawn four times larger, piece by piece), so that
    it stays round when the camera comes so close that one point of the picture is as large as a finger."""
    H, W = b.shape; out = np.zeros((H, W), np.uint8); p = np.pad(b, m).astype(np.float32)
    for y in range(0, H, tile):
        for x in range(0, W, tile):
            h, w = min(tile, H - y), min(tile, W - x); q = p[y : y + h + 2 * m, x : x + w + 2 * m]
            if not q.any(): continue
            if q.all(): out[y : y + h, x : x + w] = 255; continue
            g = cv2.resize(cv2.GaussianBlur(q, (0, 0), 1.15), None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC) > .5; i, o = (cv2.distanceTransform(k.astype(np.uint8), cv2.DIST_L2, 0) for k in (g, ~g)); d = cv2.resize(np.where(g, i - .5, .5 - o) / s, (w + 2 * m, h + 2 * m), interpolation=cv2.INTER_AREA)[m : m + h, m : m + w]
            out[y : y + h, x : x + w] = np.clip(np.round(128 + d * (127 / reach)), 0, 255)
    return out


def save(path, letters):
    """letters: (x of the middle, y of the writing line on the page in mm, points, normals, corners)"""
    with open(path, "wb") as f:
        f.write(struct.pack("<I", len(letters)))
        for x, y, p, n, i in letters: f.write(struct.pack("<ffII", x, y, len(p), len(i) * 3)); f.write(p.astype("<f4").tobytes() + n.astype("<f4").tobytes() + i.astype("<u4").tobytes())
    print(path.name, len(letters), "letters", sum(len(q[2]) for q in letters), "points")
