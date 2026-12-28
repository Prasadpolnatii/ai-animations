"""Lion and bull for the coins, as a relief made from two sculptures: "Lion Head" and "Bull Head" from Poly Haven (CC0, https://polyhaven.com).

    python assets/beasts.py lion.gltf bull.gltf assets/letters/beasts.png

Seen from the side, how far every spot of the sculpture stands out becomes its height on the coin. As on the coins of Croesus the lion is on the left, the
bull on the right, face to face. 8 bits, 0 = the ground of the coin.
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes, distance_transform_edt, gaussian_filter, label

KIND = {5123: "<u2", 5125: "<u4", 5126: "<f4"}; WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def mesh(src):
    g = json.loads(src.read_text()); raw = (src.parent / g["buffers"][0]["uri"]).read_bytes(); P, I, base = [], [], 0

    def read(i):
        a = g["accessors"][i]; v = g["bufferViews"][a["bufferView"]]; return np.frombuffer(raw, KIND[a["componentType"]], a["count"] * WIDE[a["type"]], v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(a["count"], -1)
    for m in g["meshes"]:
        for q in m["primitives"]: p = read(q["attributes"]["POSITION"]).astype("f8"); P.append(p); I.append(read(q["indices"]).astype("i8").ravel() + base); base += len(p)
    return np.concatenate(P), np.concatenate(I).reshape(-1, 3)


def main_piece(P, I):
    """Without plinth or base plate: the largest part that hangs together."""
    _, same = np.unique(np.round(P, 6), axis=0, return_inverse=True); same = same.ravel(); root = np.arange(same.max() + 1)

    def find(a):
        while root[a] != a: root[a] = root[root[a]]; a = root[a]
        return a
    for a, b, c in same[I]: a, b, c = find(a), find(b), find(c); root[b] = a; root[c] = a
    top = np.array([find(a) for a in same[I[:, 0]]]); names, n = np.unique(top, return_counts=True); return I[top == names[n.argmax()]]


def side(P, I, turn, tilt, size):
    """Depth of the sculpture, seen from its side; turn: degrees round the upright axis, tilt: head down or up."""
    a, b = np.radians(turn), np.radians(tilt); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); T = np.array([[np.cos(b), -np.sin(b), 0], [np.sin(b), np.cos(b), 0], [0, 0, 1]]); Q = (P[np.unique(I)] @ R.T) @ T.T
    full = (P @ R.T) @ T.T; lo, hi = Q.min(0), Q.max(0); s = (size - 8) / (hi[:2] - lo[:2]).max(); X = (full[:, 0] - lo[0]) * s + 4; Y = (hi[1] - full[:, 1]) * s + 4; Z = (full[:, 2] - lo[2]) * s; D = np.zeros((size, size))
    for tri in I:
        x, y, z = X[tri], Y[tri], Z[tri]; x0, x1, y0, y1 = int(x.min()), int(x.max()) + 1, int(y.min()), int(y.max()) + 1; d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if abs(d) < 1e-9: continue
        gy, gx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]; u = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / d; v = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / d; ok = (u >= -1e-3) & (v >= -1e-3) & (u + v <= 1.001)
        if ok.any(): h = u * z[0] + v * z[1] + (1 - u - v) * z[2]; sub = D[y0 : y1 + 1, x0 : x1 + 1]; m = ok[: sub.shape[0], : sub.shape[1]]; sub[m] = np.maximum(sub[m], h[: sub.shape[0], : sub.shape[1]][m])
    return D


def relief(D, steps=3):
    """A bas-relief: great differences of depth are pressed flat, small ones stay."""
    on = D > 0; lab, n = label(on); on = lab == (1 + np.argmax([np.sum(lab == i + 1) for i in range(n)])); on = binary_fill_holes(on); D = np.where(on, D, 0); size = D.shape[0]; lo, hi = np.percentile(D[on], 6), D[on].max(); d = np.clip((D - lo) / (hi - lo), 0, 1); w = on.astype(float); out = 0.42 * d
    for k, g in zip(range(steps), (0.55, 0.50, 0.40)):
        s = size * (0.050 / 2.4**k); soft = gaussian_filter(d * w, s) / (gaussian_filter(w, s) + 1e-6); out += g * np.tanh((d - soft) * 5.5) / 2.2
    edge = np.clip(distance_transform_edt(on) / (size * 0.020), 0, 1); out = (out - out[on].min()) / (np.percentile(out[on], 99.6) - out[on].min()); return np.where(on, (0.30 + 0.70 * np.clip(out, 0, 1)) * np.sqrt(edge * (2 - edge)), 0)


if __name__ == "__main__":
    SIZE = 1400; coin = np.zeros((SIZE, SIZE)); jobs = json.loads(sys.argv[4]) if len(sys.argv) > 4 else [[50, 0, 800, 78, 300, 0.0], [-82, 0, 820, 655, 318, 0.125]]
    for src, (turn, tilt, size, x, y, cut) in zip(sys.argv[1:3], jobs):
        P, I = mesh(pathlib.Path(src)); I = main_piece(P, I); low = P[np.unique(I), 1]; I = I[(P[I, 1] > low.min() + cut * np.ptp(low)).all(1)]; print(src, len(I), "triangles", P[np.unique(I)].min(0).round(3), P[np.unique(I)].max(0).round(3)); r = relief(side(P, I, turn, tilt, size)); part = coin[y : y + size, x : x + size]; np.maximum(part, r[: part.shape[0], : part.shape[1]], out=part)
    coin = gaussian_filter(coin, 1.1); Image.fromarray((np.clip(coin, 0, 1) * 255).astype(np.uint8)).save(sys.argv[3], optimize=True); gy, gx = np.gradient(coin * 60); sh = np.clip(0.55 + 0.5 * (-gx * 0.6 + gy * 0.6 + 0.3) / np.sqrt(1 + gx**2 + gy**2), 0, 1); Image.fromarray((sh * 255).astype(np.uint8)).resize((900, 900)).save("/tmp/beasts-look.png")
