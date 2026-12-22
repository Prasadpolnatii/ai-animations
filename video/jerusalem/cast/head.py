"""Skin colour, eyes, lashes, brows, hair and beard strands. Everything is built in the rest pose and carried by the skeleton."""
import numpy as np
from body import *
lips, lids, fnail, tnail, ears = (mask(n) for n in ('lips', 'eyelids', 'fingernails', 'toenails', 'ears'))
HEADB = [BI[b] for b in BONES if b in ('head', 'jaw') or any(k in b for k in ('oris', 'levator', 'tongue', 'oculi', 'orbic', 'risor', 'tempor', 'special'))]
def lerp(a, b, t): return a + (b - a) * t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Marks:
    def __init__(s, p):
        v = p.v; s.eL, s.eR = v[grp('helper-l-eye')].mean(0), v[grp('helper-r-eye')].mean(0); s.eye = (s.eL + s.eR) / 2; bi = np.unique(F[BODY]); hw = W[:, HEADB].sum(1); s.hv = bi[hw[bi] > .5]; b = v[s.hv]
        s.top = b[:, 1].max(); s.h = s.top - s.eye[1]; fc = F[BODY]; lp = lips(VT[FT[BODY]].mean(1)) > .5; lv = np.unique(fc[lp]); s.lipv = lv; q = v[lv]; ext = q[q[:, 2] > np.percentile(q[:, 2], 30)]; s.mouth = ext.mean(0); s.mw = np.ptp(ext[:, 0]) / 2; s.ltop, s.lbot = ext[:, 1].max(), ext[:, 1].min()
        c = b[np.abs(b[:, 0]) < .012]; f = c[c[:, 2] > s.mouth[2] - .03]; n = f[(f[:, 1] < s.eye[1]) & (f[:, 1] > s.mouth[1] + .005)]; s.nose = n[n[:, 2].argmax()]; d = f[(f[:, 1] < s.lbot - .012) & (f[:, 2] > s.mouth[2] - .022)]; s.chin = d[d[:, 1].argmin()]
        ea = np.unique(fc[ears(VT[FT[BODY]].mean(1)) > .5]); s.ear = np.array([np.abs(v[ea, 0]).mean(), v[ea, 1].mean(), v[ea, 2].mean()]); s.earz = v[ea, 2].max(); s.back = b[:, 2].min(); s.cen = np.array([0, s.eye[1] + .25 * s.h, (s.nose[2] - .02 + s.back) / 2])
def az(m, p): return np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - m.cen[2]))  # 0 = front, 180 = back
def scalp(m, p, recede=0):
    y = np.interp(az(m, p), [0, 25, 42, 56, 70, 80, 92, 112, 140, 180], [.66 + recede, .69 + recede * 1.6, .55 + recede, .30, .02, -.10, .05, -.10, -.50, -.62]); return (p[:, 1] - m.eye[1]) / m.h - y
def beardmask(m, p, full=1.):
    a = az(m, p); y, x = p[:, 1], np.abs(p[:, 0]); up = np.interp(x, [0, m.mw * .55, m.mw * 1.05, m.mw * 1.5, m.ear[0] * .8, m.ear[0]], [m.nose[1] - .010, m.nose[1] - .010, m.ltop + .004, m.ltop - .004, m.ear[1] - .012, m.eye[1] - .004]); lo = m.chin[1] - .022 - .010 * ss(20, 80, a)
    d = np.minimum(up - y, y - lo) / .007; d = np.minimum(d, (92 - a) / 4 * ss(m.chin[1], m.eye[1], y) + 2 * (1 - ss(m.chin[1], m.eye[1], y))); lp = ((x / (m.mw * 1.02)) ** 2 + ((y - m.mouth[1]) / ((m.ltop - m.lbot) * .56)) ** 2); d = np.minimum(d, (lp - 1) * 3); d = np.where(p[:, 2] < m.ear[2] - .012, -1, d)
    return np.clip(d, 0, 1)
def skin_colour(m, p, uv, tone, n, sex, hairc, bald=False, beard=0, age=0):
    """linear RGB at each vertex"""
    base = np.array(tone); c = np.tile(base, (len(p), 1)); y = p[:, 1]; hd = ss(m.chin[1] - .05, m.chin[1], y); g = lambda q, r: np.exp(-(((p - q) / r) ** 2).sum(1))
    red = .55 * g(m.nose + [0, -.004, -.004], .017) + sum(.50 * g(np.array([q * .036, m.nose[1] + .006, m.nose[2] - .034]), .024) for q in (1, -1)) + .5 * (ears(uv) > .5) + .18 * g(m.chin, .02); c *= 1 + np.clip(red, 0, 1)[:, None] * np.array([.08, -.13, -.15])
    for e in (m.eL, m.eR): c *= 1 - (.20 + .16 * age) * g(e + [0, -.014, .012], [.020, .010, .02])[:, None] * np.array([.8, 1, .9])
    c = lerp(c, base * [.86, .72, .70], (lids(uv) * .55)[:, None]); L = np.clip(lips(uv), 0, 1) * (np.abs(p[:, 0]) < m.mw * 1.1); c = lerp(c, base * ([.80, .50, .52] if sex > .5 else [.86, .44, .46]), (L * .85)[:, None])
    c = lerp(c, base * [1.25, 1.18, 1.16] + [.05, .035, .03], (np.clip(fnail(uv) + tnail(uv), 0, 1) * .8)[:, None])
    if beard: c = lerp(c, np.array(hairc) * .6 + base * .25, (beardmask(m, p) * (.75 * beard) * (hd > 0))[:, None])
    c = lerp(c, np.array(hairc) * .7 + base * .12, (ss(-.02, .06, scalp(m, p)) * (0 if bald else .9) * (y > m.chin[1]))[:, None]); return c
def eyeball(p, side, gaze=(0, 0), iris=(.10, .045, .016)):
    """smooth sphere with a corneal bulge, coloured iris and pupil; returns verts, quads, colours"""
    q = p.v[grp(f'helper-{side}-eye')]; c = (q.max(0) + q.min(0)) / 2; r = (q.max(0) - q.min(0))[:2].mean() / 2; nu, nv = 72, 44; th = np.concatenate([np.linspace(0, .62, 30), np.linspace(.68, 2.2, 15)]); ph = np.arange(nu) / nu * 2 * np.pi; t, f = np.meshgrid(th, ph, indexing='ij'); bulge = 1 + .055 * ss(.52, .30, t)
    d = np.stack([np.sin(t) * np.cos(f), np.sin(t) * np.sin(f), np.cos(t)], -1).reshape(-1, 3) * (r * bulge).reshape(-1, 1); R = rot((0, 1, 0), gaze[0]) @ rot((1, 0, 0), -gaze[1]); v = d @ R.T; a = t.ravel(); rng = np.random.default_rng(4); st = np.interp(f.ravel(), np.linspace(0, 2 * np.pi, 97), np.r_[(s_ := rng.random(96)), s_[0]]); ir = np.array(iris)
    col = np.where((a < .175)[:, None], .006, np.where((a < .44)[:, None], ir * (.55 + 1.1 * st * ss(.17, .30, a) * (1 - .6 * ss(.36, .44, a)))[:, None], np.array([.62, .55, .49]) * (1 - .30 * ss(.7, 1.3, a))[:, None])); col = np.where(((a >= .40) & (a < .50))[:, None], lerp(col, .02, (np.exp(-((a - .435) / .035) ** 2) * .8)[:, None]), col)
    i = np.arange(len(th) - 1)[:, None] * nu + np.arange(nu)[None]; j = np.arange(len(th) - 1)[:, None] * nu + (np.arange(nu)[None] + 1) % nu; return v + c, np.stack([i, i + nu, j + nu, j], -1).reshape(-1, 4), col

class Hairs:
    """strands as polylines of K points with a radius per point"""
    def __init__(s): s.p, s.r, s.c = [], [], []
    def add(s, p, r, c): s.p.append(p); s.r.append(r); s.c.append(c)
    def get(s): return np.concatenate(s.p), np.concatenate(s.r), np.concatenate(s.c)
K = 10
def scatter(rng, v, f, w, n):
    """n random points on quads weighted by per-vertex w"""
    a, b, c, d = (v[f[:, k]] for k in range(4)); ar = np.linalg.norm(np.cross(c - a, d - b), axis=1) / 2 * w[f].mean(1); q = rng.choice(len(f), n, p=ar / ar.sum()); s, t = rng.random((2, n, 1)); P = (a[q] * (1 - s) + b[q] * s) * (1 - t) + (d[q] * (1 - s) + c[q] * s) * t; nn = np.cross(b[q] - a[q], d[q] - a[q]); return P, nn / np.linalg.norm(nn, axis=1, keepdims=True), q
class Skull:
    def __init__(s, v, f): s.n = normals(v, f); s.v = v; s.t = cKDTree(v)
    def push(s, p, h):
        d, i = s.t.query(p.reshape(-1, 3), distance_upper_bound=.05); ok = np.isfinite(d); q = p.reshape(-1, 3).copy(); i2 = i[ok]; sd = ((q[ok] - s.v[i2]) * s.n[i2]).sum(1); h = np.broadcast_to(h, p.shape[:-1]).reshape(-1)[ok]; q[ok] += s.n[i2] * np.maximum(0, h - sd)[:, None]; return q.reshape(p.shape)
def grow(rng, P, N, flow, length, skull, lift, curl=0, wave=9., grav=.5, clump=0, K=K, shoulder=None, body=.004):
    n = len(P); rng_h = rng.random(n); L = length[:, None] / (K - 1); pts = [P - N * .001]; d = N * lift[:, None] + flow; d /= np.linalg.norm(d, axis=1, keepdims=True); ph = rng.random(n) * 6.28; ax = np.cross(d, N + 1e-3); ax /= np.linalg.norm(ax, axis=1, keepdims=True) + 1e-9
    for k in range(1, K):
        u = k / (K - 1); g = grav if np.isscalar(grav) else grav[:, None]; d = d + np.array([0, -1, 0]) * g * (.35 + u) + flow * .30 * (1 - u) ** 2; d /= np.linalg.norm(d, axis=1, keepdims=True); q = pts[-1] + d * L; q = skull.push(q, (.0010 + body * ss(0, .3, np.full(n, u)) * rng_h))
        if shoulder is not None: # rest on neck and shoulders
            y0 = shoulder; t = q[:, 1] < y0; q[t, 1] = y0 + (y0 - q[t, 1]) * .05; e = np.hypot(q[:, 0], q[:, 2] - skull.v[:, 2].mean() + .01); 
        pts.append(q)
    A = np.stack(pts, 1); u = np.linspace(0, 1, K)[None, :, None]
    if clump: # neighbouring strands gather into locks
        m = max(1, n // clump); c = rng.choice(n, m, replace=False); j = cKDTree(P[c]).query(P)[1]; lead = A[c][j]; A = A + (lead - A + (P - P[c][j])[:, None] * .35) * (u ** .8) * .72; ph = ph[c][j] + .5 * ph; ax = ax[c][j]
    if curl: w = np.sin(u[..., 0] * wave + ph[:, None])[..., None] * ax[:, None]; w2 = np.cos(u[..., 0] * wave + ph[:, None])[..., None] * np.cross(ax, d)[:, None]; A = A + (w + w2 * .7) * curl * ss(0, .35, u)
    return A
