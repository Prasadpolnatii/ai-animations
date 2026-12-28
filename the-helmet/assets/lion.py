"""The golden lion before the palace: "Lion Head" from Poly Haven (CC0, https://polyhaven.com/a/lion_head), without its plinth, as a shape of lens/sculpt.h.

    python assets/lion.py lion.gltf assets/models/lion.mesh      # height 1, standing on y = 0, looking along +z
"""
import json, pathlib, struct, sys
import numpy as np

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
g = json.loads(src.read_text()); raw = (src.parent / g["buffers"][0]["uri"]).read_bytes()
kind = {5123: "<u2", 5125: "<u4", 5126: "<f4"}; wide = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read(i):
    a = g["accessors"][i]; v = g["bufferViews"][a["bufferView"]]; at = v.get("byteOffset", 0) + a.get("byteOffset", 0); n = a["count"] * wide[a["type"]]
    return np.frombuffer(raw, kind[a["componentType"]], n, at).reshape(a["count"], -1)


P, N, I, base = [], [], [], 0
for m in g["meshes"]:
    for q in m["primitives"]:
        p, n, i = read(q["attributes"]["POSITION"]).astype("f8"), read(q["attributes"]["NORMAL"]).astype("f8"), read(q["indices"]).astype("i8").ravel()
        P.append(p); N.append(n); I.append(i + base); base += len(p)
P, N, I = np.concatenate(P), np.concatenate(N), np.concatenate(I).reshape(-1, 3); print(len(P), "points", len(I), "triangles", P.min(0), P.max(0))
# take the plinth away: pieces that hang together, the head is the largest
_, same = np.unique(np.round(P, 6), axis=0, return_inverse=True); same = same.ravel(); n = same.max() + 1; root = np.arange(n)


def find(a):
    while root[a] != a:
        root[a] = root[root[a]]; a = root[a]
    return a


for a, b, c in same[I]:
    a, b, c = find(a), find(b), find(c); root[b] = a; root[c] = a
top = np.array([find(a) for a in same[I[:, 0]]]); names, count = np.unique(top, return_counts=True); print("pieces", sorted(count.tolist())[-6:]); keep = np.isin(top, names[count >= count.max() * .02])
sizes = {k: (P[I[top == k].ravel()].min(0), P[I[top == k].ravel()].max(0)) for k in names[count >= count.max() * .02]}
for k, (lo, hi) in sizes.items(): print(k, count[names == k], lo.round(3), hi.round(3))
big = names[count.argmax()]; I = I[top == big]; use, new = np.unique(I, return_inverse=True); P, N, I = P[use], N[use], new.reshape(-1, 3)
lo, hi = P.min(0), P.max(0); s = 1 / (hi[1] - lo[1]); P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
with open(out, "wb") as f:
    f.write(struct.pack("<4Q", len(P), I.size, 0, 7)); f.write(P.astype("<f4").tobytes()); f.write(N.astype("<f4").tobytes()); f.write(np.full(len(P), 19, "u1").tobytes()); f.write(np.full(len(P), 128, "u1").tobytes()); f.write(I.astype("<u4").tobytes())
print(len(P), "points", len(I), "triangles", P.min(0).round(2), P.max(0).round(2))
