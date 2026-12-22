"""Garments as flat panels or shells, draped by drape.cpp over the moving body."""
import subprocess, tempfile, os, struct
import numpy as np
from body import *
DRAPE = os.environ.get('DRAPE', '/tmp/claude-0/s/172118526523/scratchpad/jer/drape'); FPS = 60
class Cloth:
    def __init__(s): s.x, s.f, s.e, s.seam, s.pins, s.belt, s.uv = np.zeros((0, 3)), np.zeros((0, 4), int), [], [], [], [], np.zeros((0, 2))
    def grid(s, X, keep=None, rest=None, uv=None):
        """X: (r, c, 3) particle grid (rows go down). keep: (r-1, c-1) cells. rest: (r, c, 2 or 3) rest shape, X itself by default. Returns index grid (-1 = unused)."""
        r, c = X.shape[:2]; keep = np.ones((r - 1, c - 1), bool) if keep is None else keep; use = np.zeros((r, c), bool)
        for a in (0, 1):
            for b in (0, 1): use[a:r - 1 + a, b:c - 1 + b] |= keep
        I = np.full((r, c), -1); I[use] = np.arange(use.sum()) + len(s.x); s.x = np.concatenate([s.x, X[use]]); R = X if rest is None else rest; s.uv = np.concatenate([s.uv, (np.stack(np.meshgrid(np.linspace(0, 1, r), np.linspace(0, 1, c), indexing='ij'), -1) if uv is None else uv)[use]]); q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1)[keep]; s.f = np.concatenate([s.f, q])
        def link(da, db, k, need=None):
            a = I[max(0, -da):r - max(0, da), max(0, -db):c - max(0, db)]; b = I[max(0, da):, max(0, db):c + min(0, db)] if db >= 0 else I[da:, :c + db]; a = I[:r - da, max(0, -db):c - max(0, db)]; b = I[da:, max(0, db):c + min(0, db)]; ra = R[:r - da, max(0, -db):c - max(0, db)]; rb = R[da:, max(0, db):c + min(0, db)]; l = np.linalg.norm(ra - rb, axis=-1); ok = (a >= 0) & (b >= 0)
            if da == 2 or db == 2: mid = I[da // 2:r - da + da // 2, db // 2:c - db + db // 2]; ok &= mid >= 0
            s.e.append(np.stack([a[ok], b[ok], l[ok], np.full(ok.sum(), k)], 1))
        link(1, 0, 0); link(0, 1, 0); link(1, 1, s.shear); link(1, -1, s.shear); link(2, 0, s.bend); link(0, 2, s.bend); return I
    shear, bend = 6e-7, 3e-5
def drape(cloth, tris, frames, out, gap=.004, mu=.35, cinch=.012, belt_at=30, seam=25, sub=14, thick=.0075, drag=.6, relax=.995):
    """frames: (F, V, 3) collider; returns (len(out), P, 3)"""
    e = np.concatenate(cloth.e); rng = np.random.default_rng(0); e = e[rng.permutation(len(e))]; sp = lambda a: b''.join([np.stack([a[:, 0], a[:, 1]], 1).astype('<u4').tobytes()]) # packed below
    def pack(a): r = np.zeros(len(a), dtype=[('a', '<u4'), ('b', '<u4'), ('l', '<f4'), ('k', '<f4')]); r['a'], r['b'], r['l'], r['k'] = a[:, 0], a[:, 1], a[:, 2], a[:, 3]; return r.tobytes()
    sm = np.array(cloth.seam, float).reshape(-1, 2); sm = np.concatenate([sm, np.linalg.norm(cloth.x[sm[:, 0].astype(int)] - cloth.x[sm[:, 1].astype(int)], axis=1)[:, None] if len(sm) else np.zeros((0, 1)), np.zeros((len(sm), 1))], 1); pn = np.zeros(len(cloth.pins), dtype=[('p', '<u4'), ('v', '<u4'), ('o', '<f4', 3), ('k', '<f4')])
    for i, (p, v, o, k) in enumerate(cloth.pins): pn[i] = (p, v, o, k)
    d = tempfile.mkdtemp(dir=os.path.dirname(DRAPE)); a, b = d + '/in', d + '/out'
    with open(a, 'wb') as f:
        f.write(struct.pack('<12i', frames.shape[1], len(tris), len(frames), len(cloth.x), len(e), len(sm), len(pn), len(cloth.belt), len(out), seam, belt_at, sub)); f.write(struct.pack('<12f', gap, mu, FPS, cinch, drag, thick, relax, 0, 0, 0, 0, 0))
        f.write(np.asarray(tris, '<u4').tobytes()); f.write(np.asarray(frames, '<f4').tobytes()); f.write(np.asarray(cloth.x, '<f4').tobytes()); f.write(pack(e)); f.write(pack(sm)); f.write(pn.tobytes()); f.write(np.asarray(cloth.belt, '<u4').tobytes()); f.write(np.asarray(out, '<i4').tobytes())
    subprocess.run([DRAPE, a, b], check=True); r = np.fromfile(b, '<f4').reshape(len(out), len(cloth.x), 3); os.remove(a); os.remove(b); os.rmdir(d); return r
def tunic(me, length=1.22, half=.39, sleeve=.60, arm=.27, h=.017, neck=.105, scoop=.05, belt=True):
    """two woven panels sewn at the shoulders and sides, put on in the T-pose; length from shoulder to hem"""
    c = Cloth(); v = me.skin(me.pose(TPOSE)); b = v[np.unique(F[BODY])]; b = b[(np.abs(b[:, 0]) < .3)]; sy = me.h[BI['upperarm01.L']][1]; top = sy + .085; tor = b[(b[:, 1] > .5) & (b[:, 1] < sy)]; zf, zb = tor[:, 2].max() + .03, tor[:, 2].min() - .03; nx = int(round(2 * sleeve / h)) + 1; ny = int(round(length / h)) + 1; xs = np.linspace(-sleeve, sleeve, nx); ys = top - np.linspace(0, length, ny); cx = (xs[1:] + xs[:-1]) / 2; cy = (ys[1:] + ys[:-1]) / 2; keep = (np.abs(cx)[None] < half) | (cy[:, None] > top - arm); I = []
    for z, sc in ((zf, scoop), (zb, .012)):
        k = keep & ~((np.abs(cx)[None] < neck) & (top - cy[:, None] < sc * np.sqrt(np.clip(1 - (cx[None] / neck) ** 2, 0, 1)) + 1e-9)); X = np.stack([np.tile(xs, (ny, 1)), np.tile(ys[:, None], (1, nx)), np.full((ny, nx), z)], -1); X[:, :, 0] *= 1 + .26 * np.clip((top - .45 - ys) / (length - .45), 0, 1)[:, None]; I.append(c.grid(X, k))
    A, B = I; B_ = B; c.f[len(c.f) // 2:] = c.f[len(c.f) // 2:] if 0 else c.f[len(c.f) // 2:]; nfront = (c.f.max(1) < B[B >= 0].min()).sum(); c.f[nfront:] = c.f[nfront:, ::-1]
    for j in range(nx):
        if abs(xs[j]) >= neck and A[0, j] >= 0 and B[0, j] >= 0: c.seam.append((A[0, j], B[0, j]))
    iy = int(round(arm / h)); jl = [np.flatnonzero(A[iy + 2] >= 0)[0], np.flatnonzero(A[iy + 2] >= 0)[-1]]
    for i in range(iy + 1, ny):
        for j in jl: c.seam.append((A[i, j], B[i, j]))
    ib = np.flatnonzero((A >= 0).any(1))[-1]
    under = [i for i in range(ny) if A[i, 1] >= 0][-1]
    for j in list(range(0, jl[0] + 1)) + list(range(jl[1], nx)): c.seam.append((A[under, j], B[under, j]))
    if belt: wy = me.h[BI['spine03']][1] - .02; r = int(np.argmin(abs(ys - wy - .035))); c.belt = [int(q) for M in (A, B) for i in (r, r + 1) for q in M[i] if q >= 0]
    return c
BV = np.unique(F[BODY]); BF = np.searchsorted(BV, F[BODY]); BT = np.concatenate([BF[:, [0, 1, 2]], BF[:, [0, 2, 3]]])
def mixpose(a, b, t):
    """pose a -> b; limbs aim along the shorter arc, turns are scaled"""
    q = lambda k: np.asarray(a['aim'].get(k, b['aim'].get(k)), float) / np.linalg.norm(a['aim'].get(k, b['aim'].get(k))); r = lambda k: np.asarray(b['aim'].get(k, a['aim'].get(k)), float) / np.linalg.norm(b['aim'].get(k, a['aim'].get(k))); aim = {k: (1 - t) * q(k) + t * r(k) for k in {*a['aim'], *b['aim']}}
    turn = {k: [(x, g * (1 - t)) for x, g in a['turn'].get(k, [])] + [(x, g * t) for x, g in b['turn'].get(k, [])] for k in {*a['turn'], *b['turn']}}; dp = dict(L=(-1, 0, -.25), R=(1, 0, -.25)); palm = {S: tuple((1 - t) * np.asarray(a.get('palm', {}).get(S, dp[S]), float) + t * np.asarray(b.get('palm', {}).get(S, dp[S]), float) + [0, 0, 1e-3]) for S in 'LR'}; return dict(aim=aim, turn=turn, palm=palm)
def track(me, poses, dress=45, move=50, settle=45, loop=None, loops=3):
    """poses: one pose dict or a function of phase (a walk). Returns bone matrices per frame, ground offsets, output frames."""
    P0 = poses(0.) if callable(poses) else poses; seq = [TPOSE] * dress + [mixpose(TPOSE, P0, ss_(k / move)) for k in range(1, move + 1)] + ([poses(0.)] * 12 if callable(poses) else [P0] * settle)
    if callable(poses): n0 = len(seq); seq += [poses((k % loop) / loop) for k in range(1, loop * loops + 1)]
    M = [me.pose(resolve(p, me)) for p in (seq if callable(poses) else seq[:dress + move + 1])]; M += [M[-1]] * (len(seq) - len(M)); w = W[BV]; v = me.v[BV]; X = np.stack([me.skin(m, v, w) for m in M]); g = X[:, :, 1].min(1); X[:, :, 1] -= g[:, None]; return M, g, X, (n0 if callable(poses) else len(seq) - 1)
def ss_(t): return t * t * (3 - 2 * t)
def weld(c, X):
    X = X.copy()
    if c.seam: s = np.array(c.seam); m = (X[:, s[:, 0]] + X[:, s[:, 1]]) / 2; X[:, s[:, 0]] = m; X[:, s[:, 1]] = m; 
    return X
def welded_faces(c):
    r = np.arange(len(c.x)); 
    for a, b in c.seam: r[b] = r[a]
    f = r[r][c.f]; return f
def finish(c, x, levels=1):
    """smooth render mesh from welded particles"""
    f = welded_faces(c); u, inv = np.unique(f, return_inverse=True); f = inv.reshape(-1, 4); v = x[u]; uv = c.uv[u][f]
    ok = np.array([len(set(q)) == 4 for q in f.tolist()]); f, uv = f[ok], uv[ok]
    for _ in range(levels): v, f, uv, _x = subdivide(v, f, uv)
    vu = np.zeros((len(v), 2)); vu[f.ravel()] = uv.reshape(-1, 2); return v, f, vu
def belt_ring(c, x, me_c, width=.034, out=.004, col=None):
    """a woven belt around the cinched row"""
    p = x[np.array(c.belt)]; a = np.arctan2(p[:, 0] - me_c[0], p[:, 2] - me_c[2]); n = 96; th = np.arange(n) / n * 2 * np.pi - np.pi; r = np.hypot(p[:, 0] - me_c[0], p[:, 2] - me_c[2]); R = np.zeros(n); Y = np.zeros(n)
    for i in range(n): d = np.abs((a - th[i] + np.pi) % (2 * np.pi) - np.pi); w = d < .16; R[i] = r[w].max() if w.any() else np.nan; Y[i] = p[w, 1].mean() if w.any() else np.nan
    ok = np.isfinite(R); R = np.interp(np.arange(n), np.flatnonzero(ok), R[ok]); Y = np.interp(np.arange(n), np.flatnonzero(ok), Y[ok])
    for _ in range(5): R = np.maximum(R * .5 + .25 * (np.roll(R, 1) + np.roll(R, -1)), R * .97); Y = Y * .5 + .25 * (np.roll(Y, 1) + np.roll(Y, -1))
    prof_ = [(-.5, 0), (-.42, .8), (0, 1), (.42, .8), (.5, 0)]; V = np.stack([np.stack([me_c[0] + (R + out * k) * np.sin(th), Y + width * u, me_c[2] + (R + out * k) * np.cos(th)], 1) for u, k in prof_]); m = len(prof_); i = np.arange(m - 1)[:, None] * n + np.arange(n)[None]; j = np.arange(m - 1)[:, None] * n + (np.arange(n)[None] + 1) % n; return V.reshape(-1, 3), np.stack([i, j, j + n, i + n], -1).reshape(-1, 4)
def body_lines(me):
    v = me.skin(me.pose(TPOSE)); v[:, 1] -= v[BV, 1].min(); return v
def himation(me, h=.020, hem=.30, full=1.30, slack=.045, lowpoint=None):
    """mantle over the left shoulder: from the front of that shoulder, under the right arm, round the back and up again. Left side stays open for the arm."""
    c = Cloth(); v = body_lines(me); sh = me.h[BI['upperarm01.L']]; ar = me.h[BI['upperarm01.R']]; b = v[BV]; tz = b[(np.abs(b[:, 0]) < .12) & (np.abs(b[:, 1] - 1.2) < .12)]; zc = (tz[:, 2].max() + tz[:, 2].min()) / 2; rz, rx = np.ptp(tz[:, 2]) / 2 + slack + .015, me.h[BI['upperarm01.L']][0] * .86 + slack
    n = int(round(2.0 / h)); m = int(round((sh[1] + .06 - hem) / h)); th = np.radians(np.linspace(28, 332, n)); X = np.zeros((m, n, 3)) # angle from the left side, through the front, the right side, the back
    for j, t in enumerate(th):
        s = np.abs(np.degrees(t) - 180) / 152; top = (ar[1] - .135) + (sh[1] + .055 - (ar[1] - .135)) * ss_(np.clip((s - .12) / .88, 0, 1)) ** .9; y = np.linspace(top, hem, m); flare = 1 + .34 * np.clip((1.05 - y) / .8, 0, 1); near = np.clip((y - 1.18) / .28, 0, 1); x = np.cos(t) * rx * flare; z = np.sin(t) * rz * flare; X[:, j] = np.stack([x * (1 - near) + near * (.105 + (x - .105) * .55 if s > .55 else x), y, zc + z * (1 - .55 * near * (s > .55))], 1)
    d = np.stack([np.linspace(0, 1, m)[:, None] * np.ones(n), np.ones((m, 1)) * np.linspace(0, 1, n)], -1); I = c.grid(X); 
    for e in c.e: # extra width gives folds
        a, q = X.reshape(-1, 3)[e[:, 0].astype(int)], X.reshape(-1, 3)[e[:, 1].astype(int)]; dd = a - q; e[:, 2] = np.sqrt((dd[:, [0, 2]] ** 2).sum(1) * full ** 2 + dd[:, 1] ** 2)
    c.edge = [(I[i, j], k) for j in (0, 1, 2, 3, n - 4, n - 3, n - 2, n - 1) for i in range(3) for k in (.5,)] + [(I[i, j], .5) for i in (0, 1) for j in range(6, n - 6, 3)]; c.seam = [(I[i, 0], I[i, -1]) for i in range(m) if X[i, 0, 1] < 1.02]; c.I = I; return c
def cloak(me, v, h=.020, hem=.36, full=1.25, open_=40, slack=.055):
    """mantle over both shoulders, open in front; v: the body as it stands when the cloak goes on"""
    c = Cloth(); sh = v[grp('joint-l-shoulder')].mean(0); b = v[BV]; n = int(round(2.1 / h)); L = sh[1] + .09 - hem + .16; m = int(round(L / h)); th = np.radians(np.linspace(open_, 360 - open_, n)); X = np.zeros((m, n, 3)); zc = sh[2]; mid = b[(b[:, 1] > .75) & (b[:, 1] < 1.35)]; rx = np.abs(mid[:, 0]).max() + slack; rf, rb = max(mid[:, 2].max() - zc, .16) + slack, zc - mid[:, 2].min() + slack
    for j, t in enumerate(th):
        rz = rf if np.cos(t) > 0 else rb; R = 1 / np.hypot(np.sin(t) / rx, np.cos(t) / rz); s = np.linspace(0, L, m); r0 = .085; fl = np.minimum(s, R - r0); rest_ = np.clip(s - (R - r0), 0, 9); r = r0 + fl + rest_ * .07; y = sh[1] + .09 - fl * .35 - rest_; X[:, j] = np.stack([np.sin(t) * r, y, zc + np.cos(t) * r], 1)
    I = c.grid(X)
    for e in c.e: dd = X.reshape(-1, 3)[e[:, 0].astype(int)] - X.reshape(-1, 3)[e[:, 1].astype(int)]; e[:, 2] = np.sqrt((dd[:, [0, 2]] ** 2).sum(1) * full ** 2 + dd[:, 1] ** 2)
    c.edge = [(I[i, j], .25) for i in (0, 1) for j in range(0, n, 3)]; c.I = I; return c
def veil(me, h=.018, width=1.05, length=1.15, front=.0):
    """a rectangle of cloth laid over the head"""
    c = Cloth(); v = body_lines(me); b = v[BV]; hd = b[(np.abs(b[:, 0]) < .05) & (b[:, 1] > b[:, 1].max() - .12)]; top = b[:, 1].max(); zf = hd[:, 2].max() - .022 + front; n = int(round(width / h)) | 1; m = int(round(length / h)); X = np.stack([np.tile(np.linspace(-width / 2, width / 2, n), (m, 1)), np.full((m, n), top + .012), np.tile((zf - np.linspace(0, length, m))[:, None], (1, n))], -1); X[:, :, 1] -= .10 * np.clip((X[:, :, 2] - (zf - .05)) / .05, 0, 1) ** 2 * 0; I = c.grid(X); mid = n // 2; c.edge = [(I[i, j], 2.2 if i < 2 else 1.) for i in (0, 1, 3, 6) for j in range(mid - 4, mid + 5, 2)]; c.I = I; return c
def pin_to(c, col, tri_v, start=0):
    """fasten c.edge particles to the nearest collider vertices of the first frame"""
    from scipy.spatial import cKDTree; t = cKDTree(col)
    for p, k in c.edge:
        d, i = t.query(c.x[p]); o = c.x[p] - col[i]; l = np.linalg.norm(o); o = o * min(1, .014 / max(l, 1e-6)); c.pins.append((p, i, o, k * .3))
def sandals(me, M, g, S, out, col=(.17, .085, .04)):
    """leather sole under the foot, a strap over the toes and two round the ankle, following the real foot"""
    v = me.v; foot = np.array([BI[b] for b in BONES if b == f'foot.{S}' or b.startswith('toe') and b.endswith(S)]); w = W[:, foot].sum(1); i = BV[w[BV] > .5]; A = M[BI[f'foot.{S}']]; P = v[i]; yb = P[:, 1].min(); s = P[P[:, 1] < yb + .030]; q = 1 if S == 'L' else -1
    from scipy.spatial import ConvexHull; H = s[ConvexHull(s[:, [0, 2]]).vertices][:, [0, 2]]; ce = H.mean(0); t = np.linspace(0, len(H), 60, endpoint=False); H = np.stack([np.interp(t, np.arange(len(H) + 1), np.r_[H[:, k], H[0, k]]) for k in (0, 1)], 1)
    for _ in range(3): H = .5 * H + .25 * (np.roll(H, 1, 0) + np.roll(H, -1, 0))
    H = ce + (H - ce) * (1 + .007 / np.linalg.norm(H - ce, axis=1, keepdims=True)); n = len(H); ring = lambda y, k: np.stack([ce[0] + (H[:, 0] - ce[0]) * k, np.full(n, y), ce[1] + (H[:, 1] - ce[1]) * k], 1); V = np.concatenate([ring(yb + .0035, .02), ring(yb + .0035, .97), ring(yb + .001, 1), ring(yb - .010, 1), ring(yb - .012, .97), ring(yb - .012, .02)]); a = np.arange(5)[:, None] * n + np.arange(n)[None]; b = np.arange(5)[:, None] * n + (np.arange(n)[None] + 1) % n; f = np.stack([a, b, b + n, a + n], -1).reshape(-1, 4); tf = lambda p: p @ A[:, :3].T + A[:, 3] - [0, g, 0]; out(tf(V), f[:, ::-1], col)
    F_ = F[BODY]; F_ = F_[np.isin(F_, BV[(w[BV] > .02)]).any(1) | np.isin(F_, BV[W[BV][:, BI[f'lowerleg02.{S}']] > .3]).all(1)]; T_ = np.concatenate([F_[:, [0, 1, 2]], F_[:, [0, 2, 3]]]); ank = me.h[BI[f'foot.{S}']]; toe = me.h[BI[f'toe2-1.{S}']]; ax = (toe - ank) * [1, 0, 1]; ax /= np.linalg.norm(ax)
    for o, nrm_, wd in ((toe - ax * .012, ax + [0, .10, 0], .011), (ank * .45 + toe * .55 + [0, .01, 0], ax + [0, .55, 0], .010), (ank + [0, .018, 0] + ax * .004, np.array([0, 1, 0]) - ax * .38, .010)):
        nn = nrm_ / np.linalg.norm(nrm_); d = (v[T_] - o) @ nn; cr = (np.sign(d).min(1) < 0) & (np.sign(d).max(1) > 0); pts = []
        for tr, dd in zip(T_[cr], d[cr]):
            for x_, y_ in ((0, 1), (1, 2), (2, 0)):
                if dd[x_] * dd[y_] < 0: u = dd[x_] / (dd[x_] - dd[y_]); pts.append(v[tr[x_]] * (1 - u) + v[tr[y_]] * u)
        p = np.array(pts); p = p[p[:, 1] < ank[1] + (.05 if wd == .010 and nrm_[1] > .8 else .004)] if len(p) else p
        if len(p) < 12: continue
        cen = p.mean(0); u1 = np.cross(nn, [0, 1, .01]); u1 /= np.linalg.norm(u1); u2 = np.cross(nn, u1); an = np.arctan2((p - cen) @ u2, (p - cen) @ u1); r = np.linalg.norm(p - cen, axis=1); N = 72; th = np.arange(N) / N * 2 * np.pi - np.pi; R = np.array([r[np.abs((an - t_ + np.pi) % (2 * np.pi) - np.pi) < .16].max(initial=0) for t_ in th]); R[R == 0] = np.median(R)
        for _ in range(3): R = np.maximum(R, .25 * (np.roll(R, 1) + np.roll(R, -1)) + .5 * R)
        rows = [(-.5, .0005), (-.4, .0030), (.4, .0030), (.5, .0005)]; V = np.concatenate([cen + np.cos(th)[:, None] * u1 * (R + h_)[:, None] + np.sin(th)[:, None] * u2 * (R + h_)[:, None] + nn * wd * e_ for e_, h_ in rows]); V[:, 1] = np.maximum(V[:, 1], yb - .008); a = np.arange(3)[:, None] * N + np.arange(N)[None]; b = np.arange(3)[:, None] * N + (np.arange(N)[None] + 1) % N; f = np.stack([a, b, b + N, a + N], -1).reshape(-1, 4); out(tf(V), f, col)
