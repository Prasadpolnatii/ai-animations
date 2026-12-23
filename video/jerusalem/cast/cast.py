"""The cast of the Jerusalem film.  cast.py OUTDIR [name ...]   writes OUTDIR/w<k>_<pose>.bin (24-pose walks) and OUTDIR/s<k>.bin
Every face is invented: random mixes of MakeHuman shape targets, not modelled on any real person."""
import sys, time, zlib
from figure import *; from garments import *
OUTD = sys.argv[1]; LEV = dict(young=1.)
def face(seed, sex, k=.55):
    """a distinct, believable face"""
    r = np.random.default_rng(seed); d = {}
    for fold, n, a in (('nose', 'nose-hump', .5), ('nose', 'nose-scale-vert', .35), ('nose', 'nose-width2', .4), ('nose', 'nose-width3', .45), ('nose', 'nose-point-width', .4), ('nose', 'nose-volume', .3), ('nose', 'nose-flaring', .35), ('mouth', 'mouth-scale-horiz', .4), ('mouth', 'mouth-lowerlip-volume', .4), ('mouth', 'mouth-upperlip-volume', .4), ('chin', 'chin-width', .5), ('chin', 'chin-height', .35), ('chin', 'chin-prominent', .4), ('chin', 'chin-bones', .4), ('head', 'head-fat', .35), ('head', 'head-scale-horiz', .25), ('head', 'head-scale-vert', .25), ('forehead', 'forehead-scale-vert', .3), ('forehead', 'forehead-nubian', .25)):
        x = r.normal(0, a) * k * 1.5; d[f'{fold}/{n}-{"incr" if x > 0 else "decr"}'] = min(abs(x), .95)
    for n, a in (('eye-height2', .35), ('eye-bag', .3), ('eye-scale', .25)): x = r.normal(0, a) * k * 1.4; d.update(both('eyes', f'{n}-{"incr" if x > 0 else "decr"}', min(abs(x), .8)))
    for n, a in (('cheek-bones', .45), ('cheek-volume', .4), ('cheek-inner', .3)): x = r.normal(0, a) * k * 1.4; d.update(both('cheek', f'{n}-{"incr" if x > 0 else "decr"}', min(abs(x), .9)))
    for n, a in (('mouth-corner-puller', .16), ('eye-left-slit', .10), ('eye-right-slit', .10)): d['expression/units/caucasian/' + n] = a * r.uniform(.6, 1.6) if n[0] == 'm' else a
    sh = ['head-oval', 'head-rectangular', 'head-square', 'head-round', 'head-triangular', 'head-diamond'][r.integers(6)]; d['head/' + sh] = float(r.uniform(.2, .6)); d['nose/nose-hump-incr'] = max(d.get('nose/nose-hump-incr', 0), .22 * sex); return d
MIX = lambda r: dict(caucasian=.62 + .1 * r, african=.18 - .05 * r, asian=.20 - .05 * r)
def P_(seed, sex=1, young=.75, old=.25, child=0, r=0, tone=(.305, .200, .142), **k): return dict(male=sex, age=dict(young=young, old=old, child=child), race=MIX(r), tone=tone, detail={**face(seed, sex), **k.pop('detail', {})}, seed=seed, **k)
GREY = (.10, .085, .07); D_ = lambda *a: np.array(a, float); arms = lambda **k: k
REST = dict(upperarmL=(.24, -1, .03), upperarmR=(-.24, -1, .03), forearmL=(.10, -1, .25), forearmR=(-.10, -1, .25)); LEGS = dict(thighL=(.09, -1, .05), thighR=(-.10, -1, -.03), shinL=(.02, -1, -.04), shinR=(-.02, -1, -.06))
def st(a, turn=None, curl=20, legs=LEGS, **palm): return dict(palm=palm, aim={**legs, **REST, **a}, turn={**fingers(curl), **{k: v for k, v in (turn or {}).items()}})
Y, Xx, Zz = (0, 1, 0), (1, 0, 0), (0, 0, 1)
KNEEL = dict(thighL=(.16, -1, .22), thighR=(-.16, -1, .22), shinL=(.03, -.10, -1), shinR=(-.03, -.10, -1)); KT = {'foot.L': [(Xx, 62)], 'foot.R': [(Xx, 62)]}
WALKERS = [
 (P_(11, hairlen=.17, beard=1, beardlen=.035, hair=(.022, .012, .007)), dict(m='him')),
 (P_(23, 0, .85, .15, r=.5, hairlen=.09, body=.003, tone=(.345, .232, .168)), dict(m='veil', vw=.90, vl=.80, vh=.8)), # short enough not to catch on the swinging hand
 (P_(37, 1, .30, .70, old=.7, grey=.75, hairlen=.06, body=.003, beard=1, beardlen=.055, weight=.1), dict(m='cloth', o='him')) if 0 else (P_(37, 1, .30, .70, grey=.75, hairlen=.06, body=.003, beard=1, beardlen=.055, weight=.1), dict(m='cloth')),
 (P_(41, 1, 1, 0, hairlen=.05, body=.010, curl=.004, clump=12, beard=.7, beardlen=.012, muscle=.3), dict(m=None)),
 (P_(59, 0, .55, .45, r=.2, hairlen=.09, body=.003, weight=.3), dict(m='veil', arms=dict(upperarmL=(.30, -1, .10), forearmL=(-.55, -.1, 1)), palm=dict(L=(-.5, 0, -1), R=(1, 0, -.25)))),
 (P_(67, 1, .5, .5, hairlen=.045, recede=.10, grey=.3, body=.008, beard=1, beardlen=.022, weight=.45), dict(m='him')),
 (P_(71, 1, .85, .15, r=-1, tone=(.215, .130, .088), hairlen=.05, body=.003, beard=1, beardlen=.02), dict(m='cloth', arms=dict(upperarmR=(-.26, -1, .12), forearmR=(.20, -.25, 1)), palm=dict(L=(-1, 0, -.25), R=(1, .2, 0)))),
 (P_(83, 1, .25, 0, .75, hairlen=.09, body=.012, curl=.003), dict(m=None, tl=.80, half=.31, sl=.46, arm=.20))]
CROSS = dict(thighL=(.70, .06, .72), thighR=(-.72, .10, .62), shinL=(-.93, -.20, .12), shinR=(.93, -.24, -.10)); CT = {'foot.L': [(Xx, 38)], 'foot.R': [(Xx, 38)]}
SIT = dict(thighL=(.20, 0, 1), thighR=(-.20, 0, 1), shinL=(.03, -1, .02), shinR=(-.03, -1, -.05))
STANDERS = [
 (P_(101, hairlen=.15, beard=1, beardlen=.03), dict(m='him'), st(dict(upperarmR=(-.32, -1, .22), forearmR=(-.28, .12, 1)), {'neck01': [(Y, 6)]}, 13, R=(.75, .65, 0))),
 (P_(103, 0, .8, .2, r=.4, hairlen=.09, body=.003, tone=(.335, .225, .160)), dict(m='veil'), st(dict(upperarmL=(.22, -1, .10), forearmL=(-.86, -.02, .52), upperarmR=(-.22, -1, .20), forearmR=(.80, .06, .66)), None, 17, L=(0, -.1, -1), R=(0, -.1, -1))),
 (P_(107, 1, .45, .55, grey=.45, hairlen=.05, body=.003, beard=1, beardlen=.05), dict(m='cloth'), st(dict(upperarmR=(-.26, -1, .10), forearmR=(.30, -.2, 1)), {'neck01': [(Y, -8)]}, 16, R=(.9, .45, 0))),
 (P_(109, 1, .6, .4, hairlen=.12, beard=1, beardlen=.04), dict(m='him'), st(dict(upperarmL=(.75, -.12, .55), forearmL=(.28, 1, .32), upperarmR=(-.75, -.12, .55), forearmR=(-.28, 1, .32)), {'neck01': [(Xx, -14)], 'head': [(Xx, -12)]}, 9, L=(-.35, .2, 1), R=(.35, .2, 1))),
 (P_(5, 1, .9, .1, hairlen=.24, beard=1, beardlen=.04, hair=(.026, .014, .008), lift=.2, height=.15), dict(m='him', long=1), st(dict(upperarmL=(.24, -1, .05), forearmL=(.08, -1, .35)))),
 (P_(5, 1, .9, .1, hairlen=.24, beard=1, beardlen=.04, hair=(.026, .014, .008), lift=.2, height=.15), dict(m='him', long=1), dict(aim={**KNEEL, **dict(upperarmL=(.18, -.75, .75), upperarmR=(-.18, -.75, .75), forearmL=(-.46, .55, 1), forearmR=(.46, .55, 1))}, palm=dict(L=(-1, 0, .2), R=(1, 0, .2)), turn={**fingers(9), **KT, 'spine05': [(Xx, 10)], 'spine03': [(Xx, 8)], 'neck01': [(Xx, 14)], 'head': [(Xx, 14)]})),
 (P_(113, 0, .05, .95, r=.1, hairlen=.09, body=.003, grey=.9, tone=(.32, .215, .155), weight=-.2), dict(m='veil'), st(dict(upperarmR=(-.22, -1, .25), forearmR=(.30, -.10, 1)), {'spine03': [(Xx, 9)], 'neck01': [(Xx, 12)]}, 30, R=(.35, -1, 0))),
 (P_(127, 1, .30, 0, .70, hairlen=.10, body=.012, curl=.003), dict(m=None, tl=.86, half=.32, sl=.48, arm=.21), st(dict(upperarmR=(-.28, -1, .18), forearmR=(-.18, .0, 1)), {'neck01': [(Xx, -8)]}, 12, R=(.6, .8, 0))),
 (P_(131, 1, .1, .9, grey=.95, hairlen=.10, recede=.08, beard=1, beardlen=.075), dict(m='cloak'), st(dict(upperarmL=(.25, -1, .10), forearmL=(-.84, -.04, .54), upperarmR=(-.25, -1, .22), forearmR=(.78, .05, .68)), {'neck01': [(Xx, 6)]}, 18, L=(0, -.1, -1), R=(0, -.1, -1))),
 (P_(137, 1, .75, .25, r=-1, tone=(.225, .138, .094), hairlen=.045, body=.008, curl=.004, clump=10, beard=1, beardlen=.02), dict(m='him'), st(dict(upperarmL=(.28, -1, .12), forearmL=(.10, -.1, 1)), {'neck01': [(Y, 10)]}, 15, L=(-.8, .6, 0))),
 (P_(139, 1, .95, .05, hairlen=.12, beard=.8, beardlen=.02), dict(m=None), dict(aim={**KNEEL, **dict(upperarmL=(.22, -.80, .55), upperarmR=(-.22, -.80, .55), forearmL=(-.40, .62, 1), forearmR=(.40, .62, 1))}, palm=dict(L=(-.55, .6, -.6), R=(.55, .6, -.6)), turn={**fingers(17), **KT, 'spine05': [(Xx, 6)], 'spine03': [(Xx, 8)], 'neck01': [(Xx, 12)], 'head': [(Xx, 12)]})),
 # sitting (Luke 2:46): the boy cross-legged on the pavement, three teachers on benches
 (P_(127, 1, .30, 0, .70, hairlen=.10, body=.012, curl=.003), dict(m=None, tl=1.04, half=.33, sl=.46, arm=.21), dict(aim={**CROSS, **dict(upperarmL=(.30, -1, .30), forearmL=(.42, -.62, .80), upperarmR=(-.26, -1, .34), forearmR=(-.10, .22, 1))}, palm=dict(L=(0, -1, .1), R=(.55, .85, 0)), turn={**fingers(14), **CT, 'spine05': [(Xx, 8)], 'spine03': [(Xx, 4)], 'neck01': [(Xx, -9)], 'head': [(Xx, -7)]}), dict(floor=.016)),
 (P_(151, 1, .1, .9, grey=.95, hairlen=.09, recede=.06, beard=1, beardlen=.075), dict(m='him'), dict(aim={**SIT, **dict(upperarmL=(.22, -1, .28), forearmL=(-.02, -.44, 1), upperarmR=(-.26, -.9, .42), forearmR=(.02, .38, 1))}, palm=dict(L=(0, -1, 0), R=(.75, .65, 0)), turn={**fingers(14), 'spine05': [(Xx, 5)], 'neck01': [(Xx, 9)], 'head': [(Xx, 5)]}), dict(seat=.43)),
 (P_(157, 1, .45, .55, grey=.35, hairlen=.05, body=.003, beard=1, beardlen=.045), dict(m='cloth'), dict(aim={**SIT, **dict(upperarmL=(.22, -1, .34), forearmL=(-.04, -.47, 1), upperarmR=(-.22, -1, .34), forearmR=(.04, -.58, 1))}, palm=dict(L=(0, -1, 0), R=(0, -1, 0)), turn={**fingers(16), 'spine05': [(Xx, 10)], 'spine03': [(Xx, 5)], 'neck01': [(Xx, 6)], 'head': [(Xx, 3)]}), dict(seat=.43)),
 (P_(163, 1, .65, .35, grey=.12, hairlen=.10, beard=1, beardlen=.05), dict(m='him'), dict(aim={**SIT, **dict(upperarmL=(.22, -1, .28), forearmL=(-.02, -.44, 1), upperarmR=(-.26, -.95, .30), forearmR=(-.05, .05, 1))}, palm=dict(L=(0, -1, 0), R=(.35, .95, 0)), turn={**fingers(12), 'spine05': [(Xx, 7)], 'neck01': [(Xx, 8)], 'head': [(Xx, 4)]}), dict(seat=.43))]
def bench(X, M, me, top, t0, t1, wide=.60, deep=.17):
    """the seat as a moving box for the cloth: it slides in from behind while the person sits down, so the robe ends up under the thighs and in front of the bench"""
    z1 = (M[-1][BI['upperleg01.L'], :, :3] @ me.h[BI['upperleg01.L']] + M[-1][BI['upperleg01.L'], :, 3])[2]; n = 9; g = np.linspace(-1, 1, n); a, b = [q.ravel() for q in np.meshgrid(g, g, indexing='ij')]; V_, T_ = [], []; i = (np.arange(n - 1)[:, None] * n + np.arange(n - 1)[None]).ravel()
    for ax in range(3):
        for q in (-1, 1):
            p = np.zeros((n * n, 3)); p[:, ax] = q; p[:, (ax + 1) % 3] = a; p[:, (ax + 2) % 3] = b; k = i + len(V_) * n * n; f = np.concatenate([np.stack([k, k + n, k + n + 1], 1), np.stack([k, k + n + 1, k + 1], 1)]); T_.append(f if q > 0 else f[:, ::-1]); V_.append(p)
    v = np.concatenate(V_) * [wide, top / 2, deep] + [0, top / 2, 0]; off = np.array([z1 - 1.3 * (1 - ss_(np.clip((k - t0) / (t1 - t0), 0, 1))) for k in range(len(X))]); return z1, np.concatenate([X, v[None] + np.stack([0 * off, 0 * off, off], 1)[:, None]], 1), np.concatenate(T_)
def sit_height(me, pose, top):
    """tilt the thighs until the seat of the body rests on the bench with the feet on the ground"""
    lo, hi = -.45, .45
    for _ in range(12):
        s = (lo + hi) / 2; p = dict(pose, aim={**pose['aim'], 'thighL': (.20, s, 1), 'thighR': (-.20, s, 1)}); m = me.pose(resolve(p, me)); v = me.skin(m)[BV]; z = (m[BI['upperleg01.L'], :, :3] @ me.h[BI['upperleg01.L']] + m[BI['upperleg01.L'], :, 3])[2]; b = v[(np.abs(v[:, 0]) < .2) & (np.abs(v[:, 2] - z) < .12), 1].min() - v[:, 1].min(); lo, hi = (s, hi) if b > top + .014 else (lo, s)
        # thighs pointing up (s > 0) put the hips below the knees
    return p
def dress(me, look, M, g, X, first, outs, walk_, BT=BT):
    """drape every garment; outs: frames wanted. Returns a function that adds the clothes of output k to a figure."""
    h = .021 if walk_ else .0165; c = tunic(me, length=look.get('tl', 1.27 if look.get('long') else 1.22), half=look.get('half', .39), sleeve=look.get('sl', .60), arm=look.get('arm', .27), h=h); fr = list(range(38, len(X))); r = weld(c, drape(c, BT, X, fr, sub=12 if walk_ else 16)); fw = welded_faces(c); tt = np.concatenate([fw[:, [0, 1, 2]], fw[:, [0, 2, 3]]]); col = np.concatenate([X[fr], r], 1); ct = np.concatenate([BT, tt + X.shape[1]]); m = look['m']; q = s = None; head = m in ('veil', 'cloth'); hq = h + .003
    if m == 'him': q = himation(me, h=hq); s0 = 0
    elif m == 'cloak': s0 = first - 38; q = cloak(me, me_at(me, M, g, first), h=hq)
    elif m == 'veil': q = veil(me, h=hq * look.get('vh', 1), width=look.get('vw', 1.05), length=look.get('vl', 1.15)); s0 = 0
    elif m == 'cloth': q = veil(me, h=hq * .8, width=.86, length=.74); s0 = 0
    if q is not None:
        if walk_ or m != 'cloak': pass
        pin_to(q, col[s0], None); C2 = col[s0:]; ex = 0
        if m == 'cloak' and not walk_: C2 = np.concatenate([C2, np.repeat(C2[-1:], 40, 0)]); ex = 40
        s = drape(q, ct, C2, [o - 38 - s0 + (ex if not walk_ else 0) for o in outs], gap=(.018 if walk_ else .012) if head else .016 if walk_ else .013, seam=22 if q.seam else 1, mu=.6, sub=12 if walk_ else 16, thick=.009)
    s = None if s is None else weld(q, s); rt = r[[o - 38 for o in outs]]
    if walk_: n = 24; w = np.arange(n)[:, None, None] / n; rt = rt[n:] * (1 - w) + rt[:n] * w; s = None if s is None else s[n:] * (1 - w) + s[:n] * w
    def add(o, k, Xk):
        v, f, uv = finish(c, rt[k], 1); sw = np.abs(uv[f].mean(1)[:, 1] - .5); fc = np.tile([-1., 0, 0], (len(f), 1)); 
        if not head or m == 'cloth': wd = look.get('sl', .60) * 2; b = np.abs(sw * wd - .155) < .013; fc[b] = [-4., 0, 0]
        o.mesh(v, f, CLOTH, fc=fc); w_ = Xk[(np.abs(Xk[:, 1] - me_h(me, X, 1.05)) < .06) & (np.abs(Xk[:, 0]) < .2)]
        if c.belt and m != 'him': ce = rt[k][np.array(c.belt)]; v, f = belt_ring(c, rt[k], np.array([(ce[:, 0].max() + ce[:, 0].min()) / 2, 0, (ce[:, 2].max() + ce[:, 2].min()) / 2])); o.mesh(v, f, LEATHER, c=(.15, .075, .035))
        if s is not None:
            v, f, uv = finish(q, s[k], 1); u = uv[f].mean(1); fc = np.tile([-3. if head else -2., 0, 0], (len(f), 1))
            if head: fc[(np.abs(u[:, 1] - .5) > .455) & (np.abs(u[:, 1] - .5) < .475)] = [-4., 0, 0]
            o.mesh(v, f, CLOTH, fc=fc)
            if m in ('him', 'cloak'): # tassels (tzitzit) on the corners, Numbers 15:38
                rng = np.random.default_rng(7); I = q.I
                for a, b in ((-1, 0), (-1, -1)):
                    p = s[k][I[a, b]]; n = 26; t = np.linspace(0, 1, K)[None, :, None]; A = p + rng.normal(0, .0025, (n, 1, 3)) + np.array([0, -.10, 0]) * t * rng.uniform(.8, 1.1, (n, 1, 1)) + rng.normal(0, .010, (n, 1, 3)) * t ** 2; cl = np.tile([.62, .57, .47], (n, 1)); cl[:4] = [.02, .05, .22]; A[..., 1] = np.maximum(A[..., 1], .004); o.hair(A, np.full((n, K), .0011), cl)
    return add, (s, q)
def me_at(me, M, g, i): v = me.skin(M[i]); v[:, 1] -= g[i]; return v
def me_h(me, X, y): return y
def build(name):
    t0 = time.time(); bt = BT; walk_ = name[0] == 'w'; k = int(name[1:]); spec, look = (WALKERS if walk_ else STANDERS)[k][:2]; spec = dict(spec); a = Actor(spec, seed=spec['seed'], lod=.45 if walk_ else 1.); me = a.p
    if walk_: ps = lambda ph: walk(ph, carry=look.get('arms'), palm=look.get('palm')); M, g, X, n0 = track(me, ps, dress=42, move=36, loop=72, loops=2); outs = [n0 + 3 * i for i in range(48)]; use = outs[24:]
    else:
        pose = STANDERS[k][2]; opt = STANDERS[k][3] if len(STANDERS[k]) > 3 else {}; pose = sit_height(me, pose, opt['seat']) if 'seat' in opt else pose; M, g, X, last = track(me, pose, dress=45, move=45, settle=90 if opt else 55); outs = use = [last]
        if 'floor' in opt: up = opt['floor'] * np.clip((np.arange(len(X)) - 45) / 45, 0, 1); X[:, :, 1] += up[:, None]; g = g - up
        if 'seat' in opt: nb = X.shape[1]; z, X, T_ = bench(X, M, me, opt['seat'], 50, 86); bt = np.concatenate([BT, T_ + nb]); print(name, 'bench centre', round(float(z), 3), 'hips tilt', round(pose['aim']['thighL'][1], 3))
    add, (s, q) = dress(me, look, M, g, X, (42 + 36 if walk_ else 90), outs, walk_, bt); tot = 0
    for i, fr in enumerate(use):
        o = Out(); a.pose_out(M[fr], o, g[fr]); add(o, i, X[fr]); [sandals(me, M[fr], g[fr], S, lambda v, f, cc: o.mesh(v, f, LEATHER, c=cc)) for S in 'LR']
        tot += o.write(f'{OUTD}/{name}' + (f'_{i}' if walk_ else '') + '.bin')[0]
    if walk_: # foot speed while it carries the weight = walking speed that does not slide
        z = np.array([(M[n0 + j][BI['foot.R'], :, :3] @ me.h[BI['foot.R']] + M[n0 + j][BI['foot.R'], :, 3])[2] for j in range(7, 31)]); print('stride', round(-(z[-1] - z[0]) / 23 * 72, 2), end=' ')
    print(name, f'{tot / 1e6:.2f} M triangles, {time.time() - t0:.0f} s', flush=True)
if __name__ == '__main__':
    for n in sys.argv[2:] or [f's{i}' for i in range(len(STANDERS))] + [f'w{i}' for i in range(len(WALKERS))]: build(n)
