"""Heads for the people of the film, from the free human of the MakeHuman project (all of it CC0, public domain).

    python assets/heads.py MAKEHUMAN_DIR SKINS_DIR assets/hands

Out come head-*.bin (metres, looking along +z, the middle of the head at the origin: points, four-cornered faces with their place on the
skin picture, and the two eyes) and face-*.jpg. Their eyelids are lowered: these people look down, and nobody is ever seen sharply.
"""
import json
import pathlib
import struct
import sys

import numpy as np
from PIL import Image

SRC, SKINS, OUT = map(pathlib.Path, sys.argv[1:4])
WHO = {
    "mary": ({"caucasian-female-young": 0.70, "asian-female-young": 0.15, "african-female-young": 0.15}, "young_lightskinned_female_diffuse3", 24),
    "young": ({"caucasian-male-young": 0.75, "african-male-young": 0.25}, "young_lightskinned_male_diffuse3", 16),
    "man": ({"caucasian-male-young": 0.55, "caucasian-male-old": 0.45}, "middleage_lightskinned_male_diffuse", 14),
    "old": ({"caucasian-male-old": 0.95}, "old_lightskinned_male_diffuse", 18),
}
V, VT, F, FT, EYES, group = [], [], [], [], {"l": set(), "r": set()}, ""
for line in open(SRC / "base.obj"):
    p = line.split()
    if not p: continue
    if p[0] == "v": V.append([float(x) for x in p[1:4]])
    elif p[0] == "vt": VT.append([float(x) for x in p[1:3]])
    elif p[0] == "g": group = p[1]
    elif p[0] == "f":
        q = [x.split("/") for x in p[1:]]
        if group == "body": F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q])
        elif group in ("helper-l-eye", "helper-r-eye"): EYES[group[7]].update(int(x[0]) - 1 for x in q)
V, VT = np.array(V), np.array(VT); weights = json.load(open(SRC / "default_weights.mhw"))["weights"]
keep = [i for i, f in enumerate(F) if min(VT[j][0] for j in FT[i]) > 0.63 and 0.13 < min(VT[j][1] for j in FT[i]) and max(VT[j][1] for j in FT[i]) < 0.87
        and min(V[j][1] for j in F[i]) > 5.6 and max(abs(V[j][0]) for j in F[i]) < 1.05]          # a hand lies on the same corner of the skin picture
used = sorted({j for i in keep for j in F[i]}); new = {j: k for k, j in enumerate(used)}

for who, (targets, skin, lid) in WHO.items():
    P = V.copy()
    for t, amount in targets.items():
        for line in open(SRC / f"{t}.target"):
            q = line.split()
            if q and q[0] != "#": P[int(q[0])] += amount * np.array([float(x) for x in q[1:4]])
    P *= 0.1; eyes = []
    for side in "lr":
        e = P[sorted(EYES[side])]; c = (e.min(0) + e.max(0)) / 2; r = float((e[:, 0].max() - e[:, 0].min()) / 2); eyes.append((c, r))
        for bone, turn in ((f"orbicularis03.{side.upper()}", lid), (f"orbicularis04.{side.upper()}", -4)):
            a = np.radians(turn); R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
            for i, w in weights[bone]: P[i] += w * ((R @ (P[i] - c)) + c - P[i])
    pts = P[used]; top = pts[:, 1].max(); chin = pts[(np.abs(pts[:, 0]) < 0.02) & (pts[:, 2] > eyes[0][0][2] - 0.03)][:, 1]; middle = np.array([0, top - 0.115, (pts[pts[:, 1] > top - 0.10][:, 2].min() + pts[pts[:, 1] > top - 0.10][:, 2].max()) / 2])
    im = Image.open(SKINS / f"{skin}.png").convert("RGB"); W, H = im.size; uv = np.array([[VT[j] for j in FT[i]] for i in keep]); lo, hi = np.maximum(np.floor(uv.reshape(-1, 2).min(0) * [W, H]) - 3, 0), np.minimum(np.ceil(uv.reshape(-1, 2).max(0) * [W, H]) + 3, [W, H]); im.crop((int(lo[0]), int(H - hi[1]), int(hi[0]), int(H - lo[1]))).save(OUT / f"face-{who}.jpg", quality=90)
    c = (uv * [W, H] - lo) / (hi - lo); c[..., 1] = 1 - c[..., 1]; print(who, "points", len(used), "faces", len(keep), "| wide", round(float(np.ptp(pts[pts[:, 1] > top - 0.12][:, 0])) * 100, 1), "deep", round(float(np.ptp(pts[pts[:, 1] > top - 0.10][:, 2])) * 100, 1), "cm | eyes", np.round((eyes[0][0] - middle) * 100, 1), round(eyes[0][1] * 100, 2))
    with open(OUT / f"head-{who}.bin", "wb") as f:
        f.write(struct.pack("<2I", len(used), len(keep))); f.write((pts - middle).astype("<f4").tobytes()); f.write(np.array([[new[j] for j in F[i]] for i in keep], "<u4").tobytes()); f.write(c.astype("<f4").tobytes()); f.write(np.array([[*(e - middle), r] for e, r in eyes], "<f4").tobytes())
