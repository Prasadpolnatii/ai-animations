"""Anatomical people for the Jerusalem film: MakeHuman / MPFB2 base mesh, targets, rig and weights (CC0, shipped in the `anny` wheel).
Coordinates while building: metres, x = the person's left, y up, z forward, feet on y = 0."""
import json, gzip, functools, os
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
D = Path(os.environ.get('MPFB', '/tmp/claude-0/s/172118526523/scratchpad/mh_dl/anny/anny/data/mpfb2')); T = D / 'targets'

def read_obj():
    v, vt, f, ft, g = [], [], [], [], []; cur = ''; names = {}
    for l in open(D / '3dobjs/base.obj'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): vt.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): cur = names.setdefault(l.split()[1], len(names))
        elif l.startswith('f '):
            q = [c.split('/') for c in l.split()[1:5]]; q = q if len(q) == 4 else q + [q[-1]]; f.append([int(c[0]) - 1 for c in q]); ft.append([int(c[1]) - 1 for c in q]); g.append(cur)
    return np.array(v), np.array(vt), np.array(f), np.array(ft), np.array(g), names
V0, VT, F, FT, G, GN = read_obj()
grp = lambda n: np.unique(F[G == GN[n]])
BODY = G == GN['body']

@functools.lru_cache(None)
def target(name):
    p = T / (name + '.target.gz'); a = np.array([l.split() for l in gzip.open(p, 'rt') if l.strip() and l[0] != '#'], float).reshape(-1, 4); return a[:, 0].astype(int), a[:, 1:]
def shape(spec):
    """spec: male 0..1, age {child, young, old}, race {caucasian, african, asian}, muscle and weight -1..1, height -1..1, detail {target: amount}."""
    v = V0.copy(); add = lambda n, w: (lambda i, d: np.add.at(v, i, d * w))(*target(n)) if abs(w) > 1e-3 and (T / (n + '.target.gz')).exists() else None
    ax = lambda x: {'min': max(0, -x), 'average': 1 - abs(x), 'max': max(0, x)}; m, w = ax(spec.get('muscle', 0)), ax(spec.get('weight', 0)); h = spec.get('height', 0)
    for g, wg in (('male', spec['male']), ('female', 1 - spec['male'])):
        for a, wa in spec['age'].items():
            for r, wr in spec['race'].items(): add(f'macrodetails/{r}-{g}-{a}', wg * wa * wr)
            for mk, wm in m.items():
                for wk, ww in w.items():
                    k = wg * wa * wm * ww; add(f'macrodetails/universal-{g}-{a}-{mk}muscle-{wk}weight', k); add(f'macrodetails/height/{g}-{a}-{mk}muscle-{wk}weight-{"max" if h > 0 else "min"}height', k * abs(h)); add(f'macrodetails/proportions/{g}-{a}-{mk}muscle-{wk}weight-idealproportions', k * spec.get('ideal', .4))
    for n, a in spec.get('detail', {}).items():
        for q in ([n] if n[0] != '*' else ['l' + n[1:], 'r' + n[1:]]): # "*-eye-bag-incr" = both sides; the folder comes first: eyes/*-eye-bag-incr
            add(q, a)
    return v * .1
def both(folder, name, a): return {f'{folder}/l-{name}': a, f'{folder}/r-{name}': a}

# ---- skeleton
RIG = json.load(open(D / 'rigs/standard/rig.default.json')); RIG = RIG.get('bones', RIG); WJ = json.load(open(D / 'rigs/standard/weights.default.json'))['weights']
def order():
    out = []; todo = ['']
    while todo:
        p = todo.pop(0)
        for k, b in RIG.items():
            if b['parent'] == p: out.append(k); todo.append(k)
    return out
BONES = order(); BI = {b: i for i, b in enumerate(BONES)}; PAR = [BI.get(RIG[b]['parent'], -1) for b in BONES]
W = np.zeros((len(V0), len(BONES)), 'f')
for b, l in WJ.items():
    if b in BI and l: a = np.array(l); W[a[:, 0].astype(int), BI[b]] = a[:, 1]
W[W.sum(1) == 0, BI['root']] = 1; W /= W.sum(1, keepdims=True)
for e, b in (('helper-l-eye', 'eye.L'), ('helper-r-eye', 'eye.R'), ('helper-l-eyelashes-1', 'head'), ('helper-r-eyelashes-1', 'head')): i = grp(e); W[i] = 0; W[i, BI[b]] = 1
def joint(v, s): return v[grp(s['cube_name'])].mean(0) if s['strategy'] == 'CUBE' else v[s['vertex_index']] if s['strategy'] == 'VERTEX' else v[s['vertex_indices']].mean(0)
def rig(v): return np.array([joint(v, RIG[b]['head']) for b in BONES]), np.array([joint(v, RIG[b]['tail']) for b in BONES])
def rot(axis, deg):
    a = np.asarray(axis, float); a = a / np.linalg.norm(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def arc(a, b):
    a, b = a / np.linalg.norm(a), np.asarray(b, float) / np.linalg.norm(b); c = np.cross(a, b); n = np.linalg.norm(c); return np.eye(3) if n < 1e-7 else rot(c, np.degrees(np.arctan2(n, a @ b)))
class Person:
    def __init__(s, spec):
        s.spec = spec; s.v = shape(spec); s.v[:, 1] -= s.v[np.unique(F[BODY]), 1].min(); s.h, s.t = rig(s.v)
    def palm(s, S):
        """rest palm normal and finger direction of a hand"""
        j = lambda n: s.h[BI[f'{n}.{S}']]; d = (j('finger3-1') + j('finger4-1')) / 2 - j('wrist'); k = j('finger5-1') - j('finger2-1'); n = np.cross(k, d) if S == 'L' else np.cross(d, k); return n / np.linalg.norm(n), d / np.linalg.norm(d)
    def dir(s, a, b=None): return (s.h[BI[b]] if b else s.t[BI[a]]) - s.h[BI[a]]
    def pose(s, P):
        """P: aim {limb: direction}, turn {bone: [(axis, deg)...] extra rotation in body axes, before the parents'}. Returns per-bone 3x4 matrices."""
        R = [np.eye(3)] * len(BONES); X = [np.zeros(3)] * len(BONES); aim = {}
        for S, q in (('L', 1), ('R', -1)):
            for limb, chain, end in (('upperarm', ['upperarm01', 'upperarm02'], 'lowerarm01'), ('forearm', ['lowerarm01', 'lowerarm02'], 'wrist'), ('thigh', ['upperleg01', 'upperleg02'], 'lowerleg01'), ('shin', ['lowerleg01', 'lowerleg02'], 'foot')):
                if limb + S in P.get('aim', {}): aim[f'{chain[0]}.{S}'] = (np.asarray(P['aim'][limb + S], float), s.dir(f'{chain[0]}.{S}', f'{end}.{S}'))
        for i, b in enumerate(BONES):
            p = PAR[i]; Rp = R[p] if p >= 0 else np.eye(3); base = s.h[i] if p < 0 else X[p] + R[p] @ (s.h[i] - s.h[p])
            Q = Rp
            if b in aim: d, r0 = aim[b]; Q = arc(Rp @ r0, d) @ Rp
            S = b[-1]
            if b in (f'lowerarm02.{S}', f'wrist.{S}'): # half the twist in the forearm, the rest at the wrist, as the two bones of a real forearm do
                pr, _ = s.palm(S); ax = Q @ (s.h[BI[f'wrist.{S}']] - s.h[BI[f'lowerarm01.{S}']]); ax /= np.linalg.norm(ax); want = np.asarray(P.get('palm', {}).get(S, (-1 if S == 'L' else 1, 0, -.25)), float); u, t = Q @ pr, want; u, t = u - ax * (u @ ax), t - ax * (t @ ax)
                if np.linalg.norm(t) > .05: an = np.degrees(np.arctan2(np.cross(u, t) @ ax, u @ t)); Q = rot(ax, np.clip(an, -130, 130) * (.55 if b[0] == 'l' else 1)) @ Q
            for a, g in P.get('turn', {}).get(b, []): Q = Q @ rot(a, g)
            for a, g in P.get('world', {}).get(b, []): Q = rot(a, g) @ Q
            R[i] = Q; X[i] = base
        return np.array([np.c_[R[i], X[i] - R[i] @ s.h[i]] for i in range(len(BONES))])
    def skin(s, M, v=None, w=None):
        v = s.v if v is None else v; w = W if w is None else w; A = np.einsum('vb,bij->vij', w, M); return np.einsum('vij,vj->vi', A[:, :, :3], v) + A[:, :, 3]

# ---- poses
def fingers(curl=20, close=.75, thumb=1.):
    """a relaxed hand: the fingers lie together and curl more from the index to the little finger; the middle joint bends most; the thumb rests beside the index finger"""
    t = {}
    for S in 'LR':
        for f in range(2, 6):
            c = curl * (.72, .92, 1.10, 1.25)[f - 2]
            for k, w in ((1, .95), (2, 1.45), (3, .70)): t[f'finger{f}-{k}.{S}'] = [('flex', c * w)]
            t[f'finger{f}-1.{S}'].insert(0, ('close', close))
        t[f'finger1-1.{S}'] = [('thumbin', 24 * thumb), ('thumbopp', 16 * thumb)]; t[f'finger1-2.{S}'] = [('thumbflex', 10 + .35 * curl)]; t[f'finger1-3.{S}'] = [('thumbflex', 8 + .5 * curl)]
    return t
def resolve(P, me):
    """turn the anatomical words above into axes of this person's own hands"""
    out = {}
    for b, l in P.get('turn', {}).items():
        o = []
        for a, g in l:
            if isinstance(a, str):
                S = b[-1]; n, d = me.palm(S); j = lambda q: me.h[BI[f'{q}.{S}']]; f = b.split('-')[0]; own = lambda q: (lambda v: v / np.linalg.norm(v))(j(q + '-2') - j(q + '-1'))
                if a == 'flex': v = own(f); a = np.cross(v, n)
                elif a == 'close': v, m = own(f), own('finger3'); v, m = v - n * (v @ n), m - n * (m @ n); g = g * np.degrees(np.arctan2(np.cross(v, m) @ n, v @ m)); a = n
                elif a == 'thumbin': v, m = own('finger1'), own('finger2'); v = v - n * (v @ n); m = m - n * (m @ n); g = g * np.sign(np.cross(v, m) @ n); a = n
                elif a == 'thumbopp': a = np.cross(own('finger1'), n)
                elif a == 'thumbflex': v = me.t[BI[f'finger1-2.{S}']] - j('finger1-2'); m = own('finger2'); a = np.cross(v, m * .55 + n * .45)
            o.append((a, g))
        out[b] = o
    return {**P, 'turn': out}
from scipy.interpolate import CubicSpline
_p = np.linspace(0, 1, 11); _s = lambda a: CubicSpline(_p, a, bc_type='periodic')
HIP = _s([30, 25, 16, 6, -4, -10, -2, 16, 28, 32, 30]); KNEE = _s([5, 15, 18, 12, 6, 10, 35, 60, 55, 25, 5]); ANK = _s([0, -5, 3, 7, 10, 5, -18, -10, 0, 2, 0])
def walk(ph, amp=.86, arm=1, carry=None, palm=None):
    aim, turn = {}, fingers(20); c = np.cos(2 * np.pi * ph)
    for S, q, o in (('R', -1, 0), ('L', 1, .5)):
        x = (ph + o) % 1; h, k = np.radians(HIP(x) * amp), np.radians(max(2, KNEE(x))); aim['thigh' + S] = (.035 * q, -np.cos(h), np.sin(h)); aim['shin' + S] = (-.01 * q, -np.cos(h - k), np.sin(h - k)); turn['foot.' + S] = [((1, 0, 0), -float(ANK(x)) + np.degrees(0))]
        a = np.radians((-20 * np.cos(2 * np.pi * x) + 4) * arm); aim['upperarm' + S] = (.20 * q, -np.cos(a), np.sin(a)); b = a + np.radians(20 + 9 * (1 - np.cos(2 * np.pi * x))); aim['forearm' + S] = (.05 * q, -np.cos(b), np.sin(b))
    if carry: aim.update(carry)
    turn.update({'spine05': [((0, 1, 0), 5 * c), ((1, 0, 0), 2)], 'spine02': [((0, 1, 0), -9 * c)], 'neck01': [((0, 1, 0), 4 * c)]}); return dict(aim=aim, turn=turn, palm=palm or {})
TPOSE = dict(aim=dict(upperarmL=(1, .02, 0), upperarmR=(-1, .02, 0), forearmL=(1, .02, .02), forearmR=(-1, .02, .02), thighL=(.05, -1, 0), thighR=(-.05, -1, 0), shinL=(.0, -1, 0), shinR=(0, -1, 0)), turn={}, palm=dict(L=(0, -1, 0), R=(0, -1, 0)))

# ---- mesh helpers
def subdivide(v, f, uv, extra=None):
    """one Catmull-Clark step; uv is per face corner; extra: per-vertex attributes, averaged linearly"""
    n = len(v); e = np.sort(np.stack([f, np.roll(f, -1, 1)], 2).reshape(-1, 2), 1); ue, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1); fc = v[f].mean(1); nf = len(f)
    acc = np.zeros((len(ue), 3)); np.add.at(acc, inv, np.repeat(fc, 4, 0)); mid = (v[ue[:, 0]] + v[ue[:, 1]]) / 2; bd = cnt < 2; ep = np.where(bd[:, None], mid, (mid * 2 + acc) / 4)
    val = np.zeros(n); np.add.at(val, ue.ravel(), 1); R = np.zeros((n, 3)); np.add.at(R, ue[:, 0], mid); np.add.at(R, ue[:, 1], mid); Q = np.zeros((n, 3)); nq = np.zeros(n); np.add.at(Q, f.ravel(), np.repeat(fc, 4, 0)); np.add.at(nq, f.ravel(), 1)
    bv = np.zeros(n, bool); bv[ue[bd].ravel()] = True; val = np.maximum(val, 1)[:, None]; vp = (Q / np.maximum(nq, 1)[:, None] + 2 * R / val + (val - 3) * v) / val; BR = np.zeros((n, 3)); np.add.at(BR, ue[bd][:, 0], mid[bd]); np.add.at(BR, ue[bd][:, 1], mid[bd]); vp[bv] = v[bv] * .5 + BR[bv] * .25
    ei = n + inv.reshape(-1, 4); fi = n + len(ue) + np.arange(nf); nfac = np.stack([np.stack([f[:, k], ei[:, k], fi, ei[:, k - 1]], 1) for k in range(4)], 1).reshape(-1, 4)
    um = uv.mean(1); ue_ = (uv + np.roll(uv, -1, 1)) / 2; nuv = np.stack([np.stack([uv[:, k], ue_[:, k], um, ue_[:, k - 1]], 1) for k in range(4)], 1).reshape(-1, 4, 2); ex = None if extra is None else np.concatenate([extra, (extra[ue[:, 0]] + extra[ue[:, 1]]) / 2, extra[f].mean(1)]); return np.concatenate([vp, ep, fc]), nfac, nuv, ex
def normals(v, f):
    n = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3 if f.shape[1] == 4 else 1]] - v[f[:, 1 if f.shape[1] == 4 else 0]]); n = n if f.shape[1] == 4 else np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); o = np.zeros_like(v); [np.add.at(o, f[:, k], n) for k in range(f.shape[1])]; return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)
def mask(name):
    from PIL import Image; a = np.asarray(Image.open(D / f'textures/mpfb_{name}.jpg').convert('L'), 'f') / 255; h, w = a.shape; return lambda uv: a[np.clip(((1 - uv[..., 1]) * h).astype(int), 0, h - 1), np.clip((uv[..., 0] * w).astype(int), 0, w - 1)]
