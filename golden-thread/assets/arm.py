"""A real forearm and hand for the picture program, from the free human of the MakeHuman project (all of it CC0, public domain).

    python assets/arm.py MAKEHUMAN_DIR SKINS_DIR assets/hands

MAKEHUMAN_DIR holds base.obj, default.mhskel, default_weights.mhw and the *.target files, SKINS_DIR the photographic skins of
the "system assets" pack. Out come arm-w.bin and arm-m.bin (a woman's and a man's right arm, in metres: points, four-cornered
faces with their place on the skin picture, 22 bones, and how much every bone moves every point) and skin-w.jpg, skin-m.jpg.
"""
import json
import pathlib
import struct
import sys

import numpy as np
from PIL import Image

SRC, SKINS, OUT = map(pathlib.Path, sys.argv[1:4])
BONES = ["lowerarm01", "lowerarm02", "wrist", "metacarpal1", "metacarpal2", "metacarpal3", "metacarpal4"] + [f"finger{f}-{k}" for f in range(1, 6) for k in (1, 2, 3)]
WHO = {"w": (["caucasian-female-young", "universal-female-young-averagemuscle-averageweight"], "middleage_lightskinned_female_diffuse2.png"), "m": (["caucasian-male-young", "universal-male-young-averagemuscle-averageweight"], "middleage_lightskinned_male_diffuse.png")}

V, VT, F, FT, group = [], [], [], [], ""
for line in open(SRC / "base.obj"):
    p = line.split()
    if not p: continue
    if p[0] == "v": V.append([float(x) for x in p[1:4]])
    elif p[0] == "vt": VT.append([float(x) for x in p[1:3]])
    elif p[0] == "g": group = p[1]
    elif p[0] == "f" and group == "body": q = [x.split("/") for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q])
V, VT = np.array(V), np.array(VT)
rig, weights = json.load(open(SRC / "default.mhskel")), json.load(open(SRC / "default_weights.mhw"))["weights"]
pull = np.zeros((len(V), len(BONES)))
for k, b in enumerate(BONES):
    for i, w in weights[b + ".R"]: pull[i, k] = w
elbow = np.zeros(len(V))
for b in ("upperarm01.R", "upperarm02.R"):
    for i, w in weights[b]: elbow[i] += w
keep = [i for i, f in enumerate(F) if min(pull[j].sum() for j in f) > 0.25]
used = sorted({j for i in keep for j in F[i]}); new = {j: k for k, j in enumerate(used)}
pull[:, 0] += elbow                                          # what the upper arm would move goes with the elbow, inside the sleeve
pull = pull[used] / pull[used].sum(1, keepdims=True)

for who, (targets, skin) in WHO.items():
    P = V.copy()
    for t in targets:
        for line in open(SRC / f"{t}.target"):
            q = line.split()
            if q and q[0] != "#": P[int(q[0])] += [float(x) for x in q[1:4]]
    P *= 0.1                                                 # decimetres to metres
    joint = {k: P[v].mean(0) for k, v in rig["joints"].items()}
    frames = []
    for b in BONES:
        e = rig["bones"][b + ".R"]; head, tail = joint[e["head"]], joint[e["tail"]]; a, m, c = (joint[j] for j in rig["planes"][e["rotation_plane"]]); y = (tail - head) / np.linalg.norm(tail - head); x = np.cross(m - a, c - m); x /= np.linalg.norm(x) + 1e-12; x -= y * (x @ y); x /= np.linalg.norm(x); frames.append(np.concatenate([head, tail, x]))
    pts = P[used]; print(who, "points", len(used), "faces", len(keep), "| hand", round(float(np.linalg.norm(frames[2][:3] - frames[7 + 3 * 2 + 2][3:6])) * 100, 1), "cm from the wrist to the tip of the middle finger | forearm", round(float(np.linalg.norm(frames[0][:3] - frames[2][:3])) * 100, 1), "cm")
    im = Image.open(SKINS / skin).convert("RGB"); W, H = im.size; uv = np.array([VT[j] for i in keep for j in FT[i]]); lo, hi = np.floor(uv.min(0) * [W, H]) - 3, np.ceil(uv.max(0) * [W, H]) + 3; lo, hi = np.maximum(lo, 0), np.minimum(hi, [W, H]); im.crop((int(lo[0]), int(H - hi[1]), int(hi[0]), int(H - lo[1]))).save(OUT / f"skin-{who}.jpg", quality=93)
    with open(OUT / f"arm-{who}.bin", "wb") as f:
        f.write(struct.pack("<3I", len(used), len(keep), len(BONES))); f.write(pts.astype("<f4").tobytes()); f.write(np.array([[new[j] for j in F[i]] for i in keep], "<u4").tobytes())
        c = (np.array([[VT[j] for j in FT[i]] for i in keep]) * [W, H] - lo) / (hi - lo); c[..., 1] = 1 - c[..., 1]; f.write(c.astype("<f4").tobytes()); f.write(np.array(frames, "<f4").tobytes()); f.write(pull.astype("<f4").tobytes())
