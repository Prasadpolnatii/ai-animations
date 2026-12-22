"""Builds the finished figures (skin, eyes, hair, sandals, draped clothes) and writes them for the tracer."""
import sys, struct; from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from body import *; from head import *
CLOTH, FLESH, EYE, HAIR, LEATHER = 9, 18, 19, 20, 21
def film(p): return np.stack([p[..., 2], p[..., 0], p[..., 1]], -1)   # person space -> film space (x forward, y left, z up)
class Out:
    def __init__(s): s.p, s.n, s.vc, s.t, s.m, s.c, s.h, s.hc, s.k = [], [], [], [], [], [], [], [], 0
    def mesh(s, v, f, mat, vc=None, c=(0, 0, 0), n=None, fc=None):
        fc = np.concatenate([fc, fc]) if fc is not None and f.shape[1] == 4 else fc; f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f; f = f if fc is not None else f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; n = normals(v, f) if n is None else n
        s.p.append(film(v)); s.n.append(film(n)); s.vc.append(np.zeros_like(v) if vc is None else vc); s.t.append(f + s.k); s.m.append(np.full(len(f), mat)); s.c.append(np.tile(np.array(c, float), (len(f), 1)) if fc is None else fc); s.k += len(v)
    def hair(s, A, r, c): s.h.append(np.concatenate([film(A), r[..., None]], -1)); s.hc.append(c)
    def write(s, fn):
        P, N, VC, T, M, C = (np.concatenate(x) for x in (s.p, s.n, s.vc, s.t, s.m, s.c)); H = np.concatenate(s.h) if s.h else np.zeros((0, K, 4)); HC = np.concatenate(s.hc) if s.h else np.zeros((0, 3))
        with open(fn, 'wb') as f:
            f.write(struct.pack('<6I', 0x32474946, len(P), len(T), len(H), H.shape[1], 0))
            for a, d in ((P, '<f4'), (N, '<f2'), (VC, '<f2'), (T, '<u4'), (M, '<u2'), (C, '<f2'), (H, '<f4'), (HC, '<f2')): f.write(np.ascontiguousarray(a).astype(d).tobytes())
        return len(T), len(H)
class Actor:
    """everything that does not depend on the pose: skin patches, eyes and strands in the rest pose, with their skin weights"""
    def __init__(s, spec, seed=1, lod=1.):
        s.p = p = Person(spec); s.m = m = Marks(p); s.spec = spec; rng = np.random.default_rng(seed); hc = np.array(spec.get('hair', (.030, .017, .010))); s.hc = hc
        f, uv = F[BODY], VT[FT[BODY]]; w = W; show = np.zeros(len(p.v), bool); keep = [i for i, b in enumerate(BONES) if b in ('head', 'jaw', 'neck01', 'neck02', 'neck03', 'spine01', 'spine02', 'shoulder01.L', 'shoulder01.R', 'lowerarm01.L', 'lowerarm01.R', 'lowerarm02.L', 'lowerarm02.R', 'upperarm02.L', 'upperarm02.R', 'foot.L', 'foot.R', 'lowerleg01.L', 'lowerleg01.R', 'lowerleg02.L', 'lowerleg02.R') or 'finger' in b or 'metac' in b or 'wrist' in b or 'toe' in b or 'clavicle' in b or (spec['age'].get('child', 0) > .5 and 'upperleg02' in b)] + HEADB
        show = w[:, sorted(set(keep))].sum(1) > .5; f1 = show[f].all(1); hd = (w[:, HEADB].sum(1) > .3); fine = hd[f].any(1) | np.array([any(k in b for k in ('finger', 'toe', 'metac', 'wrist', 'foot')) for b in BONES])[w[f].sum(1).argmax(1)]; s.patch = []
        levels = [(f1 & fine, 2 if lod >= 1 else 1), (f1 & ~fine, 1)]
        for sel, L in levels:
            used, inv = np.unique(f[sel], return_inverse=True); v, q, u, x = p.v[used], inv.reshape(-1, 4), uv[sel], w[used]
            full = np.concatenate([f[sel]]); 
            for _ in range(L): v, q, u, x = subdivide(v, q, u, x)
            vu = np.zeros((len(v), 2)); vu[q.ravel()] = u.reshape(-1, 2); col = skin_colour(m, v, vu, spec['tone'], None, spec['male'], hc, spec.get('bald', 0), spec.get('beard', 0), spec.get('old', 0)); hid = x[:, [BI[b] for b in ('spine01', 'spine02', 'shoulder01.L', 'shoulder01.R', 'clavicle.L', 'clavicle.R')]].sum(1); v = v - normals(v, q) * (.006 * ss(.25, .8, hid) * ss(m.chin[1] - .085, m.chin[1] - .125, v[:, 1]))[:, None]; s.patch.append((v, q, x, col))
        s.eyes = [eyeball(p, k, spec.get('gaze', (0, -2)), spec.get('iris', (.085, .038, .014))) for k in 'lr']; hf = f[hd[f].all(1)]; n0 = normals(p.v, f); s.skull = Skull(p.v[np.unique(f)], np.searchsorted(np.unique(f), f)); s.str = []; s.grow(rng, f, hf, m, hc, lod)
    def strand(s, A, r, c, bone='head'): s.str.append((A, r, c, bone))
    def grow(s, rng, f, hf, m, hc, lod):
        p, sp = s.p.v, s.spec; tint = lambda n, g=0: hc * (.55 + .9 * rng.random((n, 1))) * (1 - g) + g * np.array([.50, .48, .45]) * (.5 + .7 * rng.random((n, 1))) if np.isscalar(g) else None
        gy = sp.get('grey', 0); mix = lambda n: np.where(rng.random((n, 1)) < gy, np.array([.26, .245, .225]) * (.55 + .6 * rng.random((n, 1))), hc * (.55 + .9 * rng.random((n, 1)))); tap = lambda n, r: r * np.linspace(1, .35, K)[None] * (.8 + .4 * rng.random((n, 1)))
        # head hair, parted in the middle and combed back
        if sp.get('hairlen', 0) > 0:
            w = np.zeros(len(p)); i = np.unique(hf); w[i] = ss(0, .05, scalp(m, p[i], sp.get('recede', 0))) * (p[i, 1] > m.chin[1] - .01); n = int(sp.get('hairs', 16000) * lod); P, N, _ = scatter(rng, p, hf, w, n); side = np.where(P[:, 0] > 0, 1., -1.); a = az(m, P); up = ss(.55, .95, (P[:, 1] - m.eye[1]) / m.h)
            flow = np.stack([side * (.95 * up + .10), -.45 * np.ones(n), -.85 * ss(100, 20, a) - .10], 1); L = sp['hairlen'] * (.72 + .45 * rng.random(n)) * (1 - .25 * ss(120, 180, a)); A = grow(rng, P, N, flow, L, s.skull, np.full(n, sp.get('lift', .22)), curl=sp.get('curl', .004), wave=sp.get('wave', 9), grav=1.3, clump=sp.get('clump', 26), body=sp.get('body', .020)); X = np.abs(A[..., 0]) / (m.ear[0] * .80); bad = ((A[..., 2] > m.eye[2] - .045) & (X < 1) & (A[..., 1] < m.eye[1] + .52 * m.h)).any(1); A = A[~bad]; n = len(A); s.strand(A, tap(n, .00032 / lod ** .5), mix(n))
        if sp.get('beard', 0): # beard and moustache
            w = np.zeros(len(p)); i = np.unique(hf); w[i] = beardmask(m, p[i]); n = int(15000 * lod * min(1, .5 + sp['beard'])); P, N, _ = scatter(rng, p, hf, w, n); mo = (P[:, 1] > m.mouth[1]) & (np.abs(P[:, 0]) < m.mw * 1.25); low = ss(m.mouth[1], m.chin[1] - .005, P[:, 1]); L = sp.get('beardlen', .035) * (.35 + .75 * low) * (.7 + .5 * rng.random(n)); L[mo] = .013 * (.8 + .4 * rng.random(mo.sum()))
            flow = np.stack([np.sign(P[:, 0]) * np.where(mo, 1.1, -.10), np.where(mo, -.8, -.75), np.where(mo, .05, .12)], 1); A = grow(rng, P, N, flow, L, s.skull, np.where(mo, .22, .55), curl=.0022, wave=9, grav=np.where(mo, .1, .45), clump=14); s.strand(A, tap(n, .00023 / lod ** .5), mix(n) * 1.1)
        for e, q in ((m.eL, 1), (m.eR, -1)): # brows and lashes
            n = int(330 * lod); u = rng.random(n); r_ = .0125; bx = e[0] + q * (-.0185 + .047 * u); by = e[1] + .0150 + sp.get('brow', 0) + .0085 * np.sin(np.pi * np.clip(u * .80, 0, 1)) - .001 * u + (rng.random(n) - .5) * .0062 * (1 - .60 * u); i = np.unique(hf); T_ = cKDTree(p[i][:, :2] + (p[i][:, 2:] < e[2]) * 9); j = i[T_.query(np.stack([bx, by], 1), k=4)[1]]; z = p[j, 2].mean(1); P = np.stack([bx, by, z], 1); N = normals(p, f)[j].mean(1); d, k_ = s.skull.t.query(P); P = P + s.skull.n[k_] * -((P - s.skull.v[k_]) * s.skull.n[k_]).sum(1)[:, None]
            fl = np.stack([q * (.35 + .9 * u), .75 - 1.1 * u, 0 * u], 1); A = grow(rng, P, N, fl, np.full(n, .0075) * (.7 + .5 * rng.random(n)) * (1.1 - .35 * u), s.skull, np.full(n, .16), curl=0, grav=0); s.strand(A, tap(n, .00013 / lod ** .5), hc * np.ones((n, 1)))
        for sd in 'lr':
            for k, up in ((1, 1), (2, -1)):
                g = grp(f'helper-{sd}-eyelashes-{k}'); q = p[g]; c = (s.p.v[grp(f'helper-{sd}-eye')].max(0) + s.p.v[grp(f'helper-{sd}-eye')].min(0)) / 2; d = np.linalg.norm(q - c, axis=1); o = np.argsort(q[:, 0]); q, d = q[o], d[o]; bins = np.array_split(np.arange(len(q)), 9); root = np.array([q[b][d[b].argmin()] for b in bins]); tip = np.array([q[b][d[b].argmax()] for b in bins]); up = 1 if tip[:, 1].mean() > c[1] else -1; n = int((85 if up > 0 else 45) * max(lod, .4)); u = np.sort(rng.random(n)) * (len(root) - 1); R0 = np.stack([np.interp(u, np.arange(len(root)), root[:, a]) for a in range(3)], 1); T0 = np.stack([np.interp(u, np.arange(len(root)), tip[:, a]) for a in range(3)], 1); D_ = (T0 - R0) * (.8 if up > 0 else .55); t = np.linspace(0, 1, K)[None, :, None]; A = R0[:, None] + D_[:, None] * t + np.array([0, .0022 * up, 0]) * t ** 2 + rng.normal(0, .0003, (n, 1, 3)) * t; s.strand(A, .00013 * np.linspace(1, .3, K)[None] * np.ones((n, 1)) / max(lod, .4) ** .5, np.tile([.012, .008, .006], (n, 1)))
    def pose_out(s, M, o, drop=0):
        for v, q, x, col in s.patch: vv = s.p.skin(M, v, x.astype(float)); vv[:, 1] -= drop; o.mesh(vv, q, FLESH, col)
        for k, S in enumerate('LR'): v, q, col = s.eyes[k]; B = M[BI['eye.' + S]] if 0 else M[BI['head']]; vv = v @ B[:, :3].T + B[:, 3]; vv[:, 1] -= drop; o.mesh(vv, q, EYE, col)
        for A, r, c, b in s.str: B = M[BI[b]]; a = A @ B[:, :3].T + B[:, 3]; a[..., 1] -= drop; o.hair(a, r, c)
