"""Faces for the people of the film. They belong to nobody: each is mixed from the free human of the MakeHuman project (all of it CC0,
public domain), after looking at photographs of real people to see how lids, brows, lips and wrinkles sit and move.

    python assets/heads.py MACRO_DIR TARGETS_DIR SKINS_DIR assets/faces TEETH_DIR TONGUE_DIR

MACRO_DIR holds base.obj, default_weights.mhw and the caucasian/asian/african macro targets, TARGETS_DIR is makehuman/data/targets.
Out come NAME.bin (metres, looking along +z, the middle between the eyes at the origin) and NAME.jpg (its skin):
    points, four-cornered faces with their place on the skin, two eyes (centre, radius), landmarks, one shape for every movement of the face, which points lie inside the mouth, then teeth and tongue with their own movement.
"""
import json
import pathlib
import struct
import sys

import numpy as np
from PIL import Image

SRC, TARGETS, SKINS, OUT = map(pathlib.Path, sys.argv[1:5])
both = lambda name, a: {name.replace("*", s): a for s in "lr"}
WHO = {
    # the giant of Gath: about forty, a heavy brow, a broad jaw, a nose that was broken once. Nobody knows what he looked like
    "giant": ({"caucasian-male-young": .46, "caucasian-male-old": .42, "african-male-young": .12, "universal-male-young-maxmuscle-averageweight": .40, "universal-male-young-maxmuscle-maxweight": .60}, {"torso/torso-scale-horiz-incr": .85, "torso/torso-scale-depth-incr": .45, "torso/torso-vshape-incr": .35, "torso/torso-muscle-pectoral-incr": .60, "torso/torso-muscle-dorsi-incr": .60, "torso/measure-shoulder-dist-incr": .35, **{f"arms/{s}-{m}-incr": .65 for s in "lr" for m in ("upperarm-muscle", "lowerarm-muscle", "upperarm-shoulder-muscle")}, **{f"arms/{s}-{m}-incr": .35 for s in "lr" for m in ("upperarm-scale-horiz", "upperarm-scale-depth", "lowerarm-scale-horiz", "lowerarm-scale-depth")}, "head/head-rectangular": .45, "head/head-square": .30, "head/head-age-incr": .30, "head/head-scale-horiz-incr": .20, "forehead/forehead-nubian-incr": .75, "forehead/forehead-scale-vert-decr": .25, "eyebrows/eyebrows-trans-forward": .85, "eyebrows/eyebrows-trans-down": .55, "nose/nose-hump-incr": .70, "nose/nose-width2-incr": .65, "nose/nose-width1-incr": .55, "nose/nose-scale-vert-incr": .25, "nose/nose-trans-in": .10, "chin/chin-width-incr": .65, "chin/chin-prominent-incr": .55, "chin/chin-bones-incr": .45, "chin/chin-height-incr": .20, "mouth/mouth-angles-down": .35, "mouth/mouth-scale-horiz-incr": .25, "mouth/mouth-laugh-lines-in": .45, **both("cheek/*-cheek-bones-incr", .65), **both("cheek/*-cheek-volume-decr", .25), **both("eyes/*-eye-push2-in", .45), **both("eyes/*-eye-scale-decr", .18), **both("eyes/*-eye-bag-incr", .35), "neck/neck-scale-horiz-incr": .55, "neck/neck-scale-depth-incr": .40}, "middleage_caucasian_male"),
    # the boy from Bethlehem: about sixteen, a slim face, clear eyes, no beard yet. Nobody knows what he looked like
    "boy": ({"caucasian-male-young": .66, "asian-male-young": .16, "african-male-young": .10, "caucasian-female-young": .08, "universal-male-young-averagemuscle-averageweight": .42, "universal-male-young-averagemuscle-minweight": .34, "universal-male-child-averagemuscle-minweight": .24}, {"head/head-oval": .45, "head/head-age-decr": .70, "head/head-fat-decr": .15, "chin/chin-width-decr": .30, "chin/chin-prominent-decr": .15, "nose/nose-scale-vert-decr": .15, "nose/nose-greek-incr": .20, "mouth/mouth-lowerlip-volume-incr": .20, "mouth/mouth-upperlip-volume-incr": .15, **both("eyes/*-eye-scale-incr", .30), "neck/neck-scale-horiz-decr": .25}, "young_caucasian_male"),
    # the king: strong nose, wide jaw, heavy brow, about 35
    "king": ({"caucasian-male-young": .55, "caucasian-male-old": .25, "asian-male-young": .10, "african-male-young": .10}, {"nose/nose-hump-incr": .55, "nose/nose-scale-vert-incr": .35, "nose/nose-width2-incr": .25, "chin/chin-width-incr": .35, "chin/chin-prominent-incr": .3, "head/head-rectangular": .35, "head/head-age-incr": .25, "eyebrows/eyebrows-trans-forward": .5, "mouth/mouth-lowerlip-volume-incr": .3, **both("cheek/*-cheek-bones-incr", .4), **both("eyes/*-eye-scale-incr", .25)}, "middleage_caucasian_male"),
    # Daniel: more than eighty, thin cheeks, deep eyes
    "daniel": ({"caucasian-male-old": .85, "asian-male-young": .05, "african-male-young": .05}, {"head/head-age-incr": .75, "nose/nose-hump-incr": .4, "nose/nose-scale-vert-incr": .45, "nose/nose-point-down": .3, "head/head-oval": .3, "eyes/l-eye-bag-incr": .5, "eyes/r-eye-bag-incr": .5, "mouth/mouth-laugh-lines-in": .5, **both("cheek/*-cheek-volume-decr", .55), **both("cheek/*-cheek-bones-incr", .35), "ears/l-ear-scale-incr": .4, "ears/r-ear-scale-incr": .4}, "old_caucasian_male"),
    # the old man of the circles: about seventy-five, a high round forehead, a broad short nose, deep lines, kind eyes. Nobody knows what he looked like
    "sage": ({"caucasian-male-old": .92, "caucasian-male-young": .08}, {"head/head-age-incr": .85, "head/head-round": .50, "forehead/forehead-scale-vert-incr": .55, "forehead/forehead-temple-decr": .25, "nose/nose-width2-incr": .50, "nose/nose-volume-incr": .30, "nose/nose-base-up": .20, "eyes/l-eye-bag-incr": .6, "eyes/r-eye-bag-incr": .6, "mouth/mouth-laugh-lines-in": .7, **both("cheek/*-cheek-bones-incr", .45), **both("eyes/*-eye-scale-incr", .15)}, "old_caucasian_male"),
    "lord1": ({"caucasian-male-young": .70, "african-male-young": .20, "asian-male-young": .10}, {"head/head-oval": .5, "nose/nose-scale-vert-incr": .3, "nose/nose-greek-incr": .3, "mouth/mouth-scale-horiz-incr": .2}, "young_caucasian_male"),
    "lord2": ({"caucasian-male-old": .55, "caucasian-male-young": .25, "asian-male-young": .20}, {"head/head-round": .6, "head/head-fat-incr": .55, "nose/nose-volume-incr": .5, "nose/nose-width2-incr": .4, "chin/chin-height-decr": .3, **both("cheek/*-cheek-volume-incr", .5)}, "middleage_asian_male"),
    "lord3": ({"african-male-young": .45, "caucasian-male-young": .30, "caucasian-male-old": .25}, {"head/head-rectangular": .5, "head/head-age-incr": .3, "nose/nose-width3-incr": .3, "chin/chin-prominent-incr": .4, **both("cheek/*-cheek-bones-incr", .5)}, "middleage_caucasian_male"),
    "lady1": ({"caucasian-female-young": .70, "asian-female-young": .15, "african-female-young": .15}, {"head/head-oval": .5, "nose/nose-scale-vert-incr": .15, "mouth/mouth-lowerlip-volume-incr": .3, "mouth/mouth-upperlip-volume-incr": .3, **both("eyes/*-eye-scale-incr", .35)}, "young_caucasian_female"),
    "lady2": ({"caucasian-female-old": .45, "caucasian-female-young": .40, "african-female-young": .15}, {"head/head-round": .4, "nose/nose-hump-incr": .3, "head/head-age-incr": .25, **both("cheek/*-cheek-bones-incr", .4)}, "middleage_caucasian_female"),
}
U = "expression/units/caucasian/"
MOVES = {
    "blink": {U + "eye-left-closure": 1, U + "eye-right-closure": 1},
    "wide": {U + "eye-left-opened-up": 1, U + "eye-right-opened-up": 1},
    "raise": {U + "eyebrows-left-up": 1, U + "eyebrows-right-up": 1},
    "worry": {U + "eyebrows-left-inner-up": 1, U + "eyebrows-right-inner-up": 1},
    "frown": {U + "eyebrows-left-down": 1, U + "eyebrows-right-down": 1},
    "open": {U + "mouth-open": 1},
    "smile": {U + "mouth-corner-puller": 1},
    "grim": {U + "mouth-depression-retraction": .7, U + "mouth-depression": .5},
    "purse": {U + "mouth-pursing": .8, U + "mouth-protusion": .5},
    "squint": {U + "eye-left-slit": 1, U + "eye-right-slit": 1},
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
V, VT = np.array(V), np.array(VT)
keep = [i for i, f in enumerate(F) if min(VT[j][0] for j in FT[i]) > 0.63 and 0.13 < min(VT[j][1] for j in FT[i]) and max(VT[j][1] for j in FT[i]) < 0.87 and min(V[j][1] for j in F[i]) > 5.6 and max(abs(V[j][0]) for j in F[i]) < 1.05]
skin_ = {j for i in keep for j in F[i]}; lip = V[[j for j in skin_ if abs(V[j][0]) < .05 and V[j][2] > 1.0]]
inner = [i for i, f in enumerate(F) if i not in set(keep) and max(abs(V[j][0]) for j in f) < .42 and min(V[j][1] for j in f) > 6.35 and max(V[j][1] for j in f) < 7.35 and min(V[j][2] for j in f) > .25]          # the cheeks from inside, the palate
used = sorted(skin_ | {j for i in inner for j in F[i]}); new = {j: k for k, j in enumerate(used)}; hidden = np.array([j not in skin_ for j in used], np.uint8); print("inside of the mouth:", len(inner), "faces")


def garment(folder):
    """A free model that is fitted to the body: every point hangs on three points of the body."""
    mh = next(pathlib.Path(folder).glob("*.mhclo")); bind, scale, on = [], {}, False
    for line in open(mh):
        q = line.split()
        if not q: continue
        if q[0] in ("x_scale", "y_scale", "z_scale"): scale["xyz".index(q[0][0])] = (int(q[1]), int(q[2]), float(q[3]))
        elif q[0] == "verts": on = True
        elif on and q[0].isdigit(): bind.append([float(x) for x in q] if len(q) >= 9 else [float(q[0])] * 3 + [1, 0, 0, 0, 0, 0])
        elif on: on = False
    vt, tri, at = [], [], {}
    for line in open(next(pathlib.Path(folder).glob("*.obj"))):
        q = line.split()
        if q and q[0] == "vt": vt.append([float(x) for x in q[1:3]])
        elif q and q[0] == "f":
            c = [[int(y) - 1 for y in x.split("/")[:2]] for x in q[1:]]
            for a, b in c: at[a] = b
            tri += [[c[0][0], c[k][0], c[k + 1][0]] for k in range(1, len(c) - 1)]
    im = np.asarray(Image.open(next(pathlib.Path(folder).glob("*.png"))).convert("RGB")); H, W = im.shape[:2]; col = np.array([im[min(H - 1, int((1 - vt[at[i]][1]) * H)), min(W - 1, int(vt[at[i]][0] * W))] if i in at else [200, 180, 170] for i in range(len(bind))], np.uint8); B = np.array(bind); I = B[:, :3].astype(int)
    put = lambda P, off=True: sum(P[I[:, k]] * B[:, 3 + k : 4 + k] for k in range(3)) + (B[:, 6:9] * [abs(P[scale[k][0]][k] - P[scale[k][1]][k]) / scale[k][2] for k in range(3)] if off else 0)
    return put, np.array(tri, np.uint32), col


wear = [garment(d) for d in sys.argv[5:7]]


def target(path):
    D = np.zeros_like(V)
    for line in open(path):
        q = line.split()
        if q and not q[0].startswith("#"): D[int(q[0])] = [float(x) for x in q[1:4]]
    return D


whole = {k: sum(a * target(TARGETS / f"{n}.target") for n, a in d.items()) * .1 for k, d in MOVES.items()}; moves = {k: v[used] for k, v in whole.items()}
OUT.mkdir(parents=True, exist_ok=True)
ONLY = sys.argv[7:]
for who, (macro, fine, skin) in WHO.items():
    if ONLY and who not in ONLY: continue
    P = V.copy()
    for t, a in macro.items(): P += a * target(SRC / f"{t}.target")
    for t, a in fine.items(): P += a * target(TARGETS / f"{t}.target")
    P *= .1; eyes = []
    for side in "lr":
        e = P[sorted(EYES[side])]; eyes.append(((e.min(0) + e.max(0)) / 2, float((e[:, 0].max() - e[:, 0].min()) / 2)))
    middle = (eyes[0][0] + eyes[1][0]) / 2; pts = P[used] - middle; front = (np.abs(pts[:, 0]) < .012) & (hidden == 0)
    nose = pts[np.where(front, pts[:, 2], -9).argmax()]; drop = np.linalg.norm(moves["open"], axis=1); lips = pts[front & (pts[:, 1] < nose[1] - .012) & (pts[:, 1] > nose[1] - .055)]; lower = drop > drop.max() * .45
    line = lips[lips[:, 2].argsort()[-6:]].mean(0); up = pts[front & ~lower & (pts[:, 1] < nose[1] - .012) & (pts[:, 2] > line[2] - .012)]; mouth = np.array([0, up[:, 1].min(), line[2]])
    corner = pts[np.linalg.norm(moves["smile"], axis=1).argmax()]; chin = pts[np.where(front & (pts[:, 1] < mouth[1] - .02) & (pts[:, 2] > mouth[2] - .035), -pts[:, 1], -9).argmax()]; ear = pts[np.where(pts[:, 0] > 0, pts[:, 0] - np.abs(pts[:, 1]) * .3 - np.maximum(0, -.05 - pts[:, 1]) * 5, -9).argmax()]; top = np.array([0, pts[:, 1].max(), pts[pts[:, 1].argmax()][2]]); back = pts[pts[:, 2].argmin()]
    marks = np.array([nose, mouth, np.abs(corner) * [1, -1, 1], chin, ear, top, back]); src = next((SKINS / skin).glob("*_diffuse*.png"))
    im = Image.open(src).convert("RGB"); W, H = im.size; uv = np.array([[VT[j] for j in FT[i]] for i in keep]); spot = uv.reshape(-1, 2).mean(0); lo, hi = np.maximum(np.floor(uv.reshape(-1, 2).min(0) * [W, H]) - 3, 0), np.minimum(np.ceil(uv.reshape(-1, 2).max(0) * [W, H]) + 3, [W, H])
    im.crop((int(lo[0]), int(H - hi[1]), int(hi[0]), int(H - lo[1]))).save(OUT / f"{who}.jpg", quality=92); c = (uv * [W, H] - lo) / (hi - lo); c[..., 1] = 1 - c[..., 1]; c = np.concatenate([c, np.full((len(inner), 4, 2), .5)])
    with open(OUT / f"{who}.bin", "wb") as f:
        f.write(struct.pack("<3I", len(used), len(keep) + len(inner), len(moves))); f.write(pts.astype("<f4").tobytes()); f.write(np.array([[new[j] for j in F[i]] for i in keep + inner], "<u4").tobytes()); f.write(c.astype("<f4").tobytes()); f.write(np.array([[*(e - middle), r] for e, r in eyes], "<f4").tobytes()); f.write(marks.astype("<f4").tobytes())
        for m in moves.values(): f.write(m.astype("<f4").tobytes())
        f.write(hidden.tobytes()); T = [(put(P) - middle, put(whole["open"], False), col, tri) for put, tri, col in wear]; f.write(struct.pack("<2I", sum(len(t[0]) for t in T), sum(len(t[3]) for t in T)))
        for k in range(3): f.write(np.concatenate([t[k] for t in T]).astype("<f4" if k < 2 else "u1").tobytes())
        o = 0
        for t in T: f.write((t[3] + o).astype("<u4").tobytes()); o += len(t[0])
    print(who, len(used), "points", len(keep), "faces | cm: nose", *(f"{n} {np.round(v * 100, 1)}" for n, v in zip(["", "mouth", "corner", "chin", "ear", "top", "back"], marks)), "| eyes", np.round((eyes[0][0] - middle) * 100, 2), round(eyes[0][1] * 100, 2))
