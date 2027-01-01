"""Two real bodies for the film: the giant and the boy. They belong to nobody: both are mixed from the free human of the MakeHuman project (all of it CC0,
public domain), with the same head as in heads.py, and can be moved by their own bones.

    python assets/body.py SRC_DIR MACRO_DIR TARGETS_DIR SKINS_DIR assets/bodies

SRC_DIR: base.obj, default.mhskel, default_weights.mhw; MACRO_DIR: the macro details; TARGETS_DIR: makehuman/data/targets.
Out come NAME.bin (metres, the soles at y = 0, looking along +z) and NAME.jpg, its skin:
    points, four-cornered faces with their place on the skin, 74 bones (head, tail, a hint for the hinge), six bones a point and how much each moves it;
    then the same six for every point of the head (heads.py), so that the neck bends and the seam stays closed, and where the eyes are.
"""
import json
import pathlib
import struct
import sys

import numpy as np
from PIL import Image

sys.argv, ARGS = [sys.argv[0]], sys.argv[1:]
SRC, MACRO, TARGETS, SKINS, OUT = map(pathlib.Path, ARGS[:5])
here = pathlib.Path(__file__).resolve().parent
code = (here / "heads.py").read_text(); space = {}
exec("import pathlib\n" + code[code.index("both = lambda"): code.index('U = "expression')], space)        # the faces as heads.py mixes them
WHO = ("giant", "boy")
SIDE = ["clavicle", "shoulder01", "upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist", "metacarpal1", "metacarpal2", "metacarpal3", "metacarpal4"] + [f"finger{f}-{k}" for f in range(1, 6) for k in (1, 2, 3)] + ["upperleg01", "upperleg02", "lowerleg01", "lowerleg02", "foot", "toe"]
MIDDLE = ["root", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"]
BONES = MIDDLE + [f"{b}.{s}" for s in "LR" for b in SIDE]

V, VT, F, FT, group = [], [], [], [], ""
for line in open(SRC / "base.obj"):
    p = line.split()
    if not p: continue
    if p[0] == "v": V.append([float(x) for x in p[1:4]])
    elif p[0] == "vt": VT.append([float(x) for x in p[1:3]])
    elif p[0] == "g": group = p[1]
    elif p[0] == "f" and group == "body": q = [x.split("/") for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q])
V, VT = np.array(V), np.array(VT)
# the head, exactly as heads.py cuts it out
keep = [i for i, f in enumerate(F) if min(VT[j][0] for j in FT[i]) > 0.63 and 0.13 < min(VT[j][1] for j in FT[i]) and max(VT[j][1] for j in FT[i]) < 0.87 and min(V[j][1] for j in F[i]) > 5.6 and max(abs(V[j][0]) for j in F[i]) < 1.05]
skin_ = {j for i in keep for j in F[i]}; inner = [i for i, f in enumerate(F) if i not in set(keep) and max(abs(V[j][0]) for j in f) < .42 and min(V[j][1] for j in f) > 6.35 and max(V[j][1] for j in f) < 7.35 and min(V[j][2] for j in f) > .25]
head = sorted(skin_ | {j for i in inner for j in F[i]}); gone = set(keep) | set(inner)
# what is left and hangs together with the body: no eye sockets, no inside of the ears
mine = [i for i in range(len(F)) if i not in gone]; up = list(range(len(V)))
def root(a):
    while up[a] != a: up[a] = up[up[a]]; a = up[a]
    return a
for i in mine:
    for j in F[i][1:]: up[root(j)] = root(F[i][0])
size = {}
for i in mine: size[root(F[i][0])] = size.get(root(F[i][0]), 0) + 1
big = max(size, key=size.get); mine = [i for i in mine if root(F[i][0]) == big]; used = sorted({j for i in mine for j in F[i]}); new = {j: k for k, j in enumerate(used)}

rig, weights = json.load(open(SRC / "default.mhskel")), json.load(open(SRC / "default_weights.mhw"))["weights"]
def home(b):
    """Small bones that this film does not move belong to the next one that it does."""
    while True:
        side = b[-2:] if b[-2:] in (".L", ".R") else ""; s = b[:-2] if side else b
        if b in BONES: return BONES.index(b)
        if s.startswith("toe"): return BONES.index("toe" + side)
        b = rig["bones"][b]["parent"]
        if b is None: return 0
pull = np.zeros((len(V), len(BONES)))
for b, w in weights.items():
    k = home(b)
    for i, x in w: pull[i, k] += x
pull /= np.maximum(pull.sum(1, keepdims=True), 1e-9)
order = np.argsort(-pull, axis=1)[:, :6]; much = np.take_along_axis(pull, order, 1); much /= much.sum(1, keepdims=True)


def target(path):
    D = np.zeros_like(V)
    for line in open(path):
        q = line.split()
        if q and not q[0].startswith("#"): D[int(q[0])] = [float(x) for x in q[1:4]]
    return D


OUT.mkdir(parents=True, exist_ok=True)
for who in WHO:
    macro, fine, skin = space["WHO"][who]; P = V.copy()
    for t, a in macro.items(): P += a * target(MACRO / f"{t}.target")
    for t, a in fine.items():
        f = TARGETS / f"{t}.target"
        if not f.exists(): print("no such shape:", t); continue
        P += a * target(f)
    P *= .1; P[:, 1] -= P[used][:, 1].min()
    joint = {k: P[v].mean(0) for k, v in rig["joints"].items()}; frames = []
    for b in BONES:
        e = rig["bones"].get(b) or rig["bones"]["toe2-1" + b[-2:]]; a, z = joint[e["head"]], joint[e["tail"]]
        if b.startswith("toe"): a = np.mean([joint[rig["bones"][f"toe{i}-1{b[-2:]}"]["head"]] for i in range(1, 6)], 0); z = a + [0, 0, .05]
        m1, m2, m3 = (joint[j] for j in rig["planes"][e["rotation_plane"]]); x = np.cross(m2 - m1, m3 - m2); x /= np.linalg.norm(x) + 1e-12; frames.append([*a, *z, *x])
    E = {"l": set(), "r": set()}; group = ""
    for line in open(SRC / "base.obj"):
        q = line.split()
        if q and q[0] == "g": group = q[1]
        elif q and q[0] == "f" and group in ("helper-l-eye", "helper-r-eye"): E[group[7]].update(int(x.split("/")[0]) - 1 for x in q[1:])
    middle = np.mean([(P[sorted(E[s])].min(0) + P[sorted(E[s])].max(0)) / 2 for s in "lr"], 0)
    im = Image.open(next((SKINS / skin).glob("*_diffuse*.png"))).convert("RGB"); W, H = im.size; im.save(OUT / f"{who}.jpg", quality=90)
    with open(OUT / f"{who}.bin", "wb") as f:
        f.write(struct.pack("<4I", len(used), len(mine), len(BONES), len(head))); f.write(P[used].astype("<f4").tobytes()); f.write(np.array([[new[j] for j in F[i]] for i in mine], "<u4").tobytes())
        c = np.array([[VT[j] for j in FT[i]] for i in mine]); c[..., 1] = 1 - c[..., 1]; f.write(c.astype("<f4").tobytes()); f.write(np.array(frames, "<f4").tobytes())
        f.write(order[used].astype("u1").tobytes()); f.write(much[used].astype("<f4").tobytes()); f.write(order[head].astype("u1").tobytes()); f.write(much[head].astype("<f4").tobytes()); f.write(middle.astype("<f4").tobytes())
    j = lambda n: np.round(joint[rig["bones"][n]["head"]], 3)
    print(who, len(used), "points", len(mine), "faces", len(head), "head points | tall", round(float(P[head][:, 1].max()), 3), "m | eyes", np.round(middle, 3), "| hip", j("upperleg01.L"), "knee", j("lowerleg01.L"), "ankle", j("foot.L"), "shoulder", j("upperarm01.L"), "elbow", j("lowerarm01.L"), "wrist", j("wrist.L"), "neck", j("neck01"), "head", j("head"), im.size)
