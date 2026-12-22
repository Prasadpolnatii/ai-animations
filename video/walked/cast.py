"""Scene meshes, second edition: the first edition's set pieces (models.py/art.py) with a staged cast, animals and varied backdrops.
Usage (geo-venv): cast.py CODEX_SOURCE_DIR OUT.json [name,name...]"""
import sys, json, gzip, base64, random
from math import *
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, SRC)
import models as m, art, geometry as geo   # reviewed first-edition model code
geo_woods = geo.woods
U = random.uniform
FLOOR = .45
C = dict(cream=(.95, .90, .80), linen=(.86, .78, .64), indigo=(.24, .30, .56), madder=(.66, .22, .17), ochre=(.84, .58, .22), umber=(.45, .30, .20), teal=(.13, .44, .48), plum=(.42, .20, .38), slate=(.38, .42, .50), sand=(.78, .64, .46), rust=(.72, .36, .18), rose=(.78, .46, .42), char=(.22, .19, .20), white=(1.12, 1.08, 1.0))
cl = lambda c, f=1., a=.30: (*[v * f for v in (C[c] if isinstance(c, str) else c)], a)
SKIN = (.70, .47, .33, .32)
def group(fn, at=(0, 0, 0), a=0, s=1, pitch=0):
    keep = m.lst; m.lst = []; fn(); v = np.concatenate(m.lst); m.lst = keep
    p = v[:, :3] * s
    if pitch: c, q = cos(pitch), sin(pitch); p = p @ np.array([[1, 0, 0], [0, c, -q], [0, q, c]]).T
    v = v.copy(); v[:, :3] = p @ m.rot(a).T + at; m.lst.append(v)
def lathe(prof, col, n=14, ex=1, ey=.80, folds=0., ph=0, t0=0, t1=tau, off=lambda z: (0, 0)):
    v = []; K = len(prof) - 1; R = lambda i, k: _pt(i, k, prof, n, ex, ey, folds, ph, t0, t1, off)
    for i in range(n):
        for k in range(K): v += m.quad(R(i, k), R(i + 1, k), R(i + 1, k + 1), R(i, k + 1))
    m.mesh(v, col); 
    if t1 - t0 < tau - .01: m.mesh(v[::-1], col)
def _pt(i, k, prof, n, ex, ey, folds, ph, t0, t1, off):
    z, r = prof[k]; t = t0 + (t1 - t0) * i / n; w = 1 + folds * sin(6 * t + ph) * (1 - z) + folds * .5 * sin(11 * t + 2 * ph) * (1 - z); o = off(z)
    return (r * w * ex * cos(t) + o[0], r * w * ey * sin(t) + o[1], z)
def limb(a, b, r0, r1, c, n=7):
    a, b = np.array(a, 'f'), np.array(b, 'f'); d = b - a; l = np.linalg.norm(d); d /= l; u = np.cross(d, [0, 0, 1] if abs(d[2]) < .95 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u); v = []
    for i in range(n):
        p = [a + r0 * (cos(t) * u + sin(t) * w) for t in (tau * i / n, tau * (i + 1) / n)]; q = [b + r1 * (cos(t) * u + sin(t) * w) for t in (tau * i / n, tau * (i + 1) / n)]
        v += m.quad(p[0], p[1], q[1], q[0]) + [q[0], q[1], b]
    m.mesh(v, c)
HANDS = dict(stand=[(-.17, -.07, .45), (.17, -.07, .45)], pray=[(-.03, -.17, .63), (.03, -.17, .63)], up=[(-.30, -.10, 1.08), (.30, -.10, 1.08)], bless=[(-.17, -.07, .46), (.20, -.26, .93)], reach=[(-.16, -.05, .47), (.10, -.40, .73)],
             open=[(-.32, -.20, .62), (.32, -.20, .62)], hold=[(-.10, -.21, .58), (.10, -.21, .58)], staff=[(-.17, -.07, .46), (.20, -.20, .66)], carry=[(-.17, -.07, .45), (.11, -.02, 1.02)], face=[(-.05, -.12, .84), (.05, -.12, .84)], point=[(-.17, -.05, .46), (.36, -.28, .80)])
def figure(robe='linen', mantle=None, pose='stand', body='stand', beard=True, veil=None, hair='char', halo=False, child=False):
    a = 2.6 if halo else .30; ph = U(0, 6)
    rc = cl(robe, 1.0 if halo else U(.92, 1.08), a); mc = cl(mantle, 1, a) if mantle else None
    low = body in ('kneel', 'sit')
    k = .60 if low else 1.; dz = lambda z: z if not low else (z * .52 if z < .5 else .26 + (z - .5) * 1.0)
    back = (lambda z: (0, .16 * (1 - min(1, z / .30)))) if body == 'kneel' else ((lambda z: (0, -.13 * (1 - min(1, z / .30)))) if body == 'sit' else (lambda z: (0, .02 * z)))
    fat = 1.45 if low else 1.
    prof = [(0, .172 * fat), (.10, .158 * fat), (.25, .140 * (fat ** .7)), (.45, .122), (.60, .120), (.70, .127), (.78, .122), (.825, .085), (.86, .045)]
    lathe([(dz(z), r) for z, r in prof], rc, 16, folds=.09, ph=ph, ey=.80 if not low else 1.0, off=back)
    if mc:
        mp = [(.12, .176 * (fat ** .8)), (.30, .160), (.50, .143), (.66, .146), (.76, .142), (.825, .105), (.865, .062)]
        lathe([(dz(z), r) for z, r in mp], mc, 14, folds=.10, ph=ph + 1, t0=-pi / 2 + .62, t1=1.5 * pi - .62, ey=.90, off=back)
    H = dz(.86)
    m.cyl(0, .0, H - .02, .040, .06, SKIN, 8); m.ball(0, -.012, H + .085, .058, .066, .078, SKIN if not halo else (1.05, .93, .78, 2.5), 10)
    hc = cl(veil, 1, a) if veil else cl(hair, 1, .30)
    m.ball(0, .016, H + .098, .068, .070, .080, hc, 10)
    if veil: lathe([(H - .10, .112), (H, .092), (H + .07, .078), (H + .13, .060)], hc, 10, t0=-pi / 2 + .75, t1=1.5 * pi - .75, ey=.95)
    else: lathe([(H - .035, .070), (H + .05, .072)], hc, 8, t0=-pi / 2 + 1.0, t1=1.5 * pi - 1.0, ey=1.0)
    if beard and not child: m.ball(0, -.048, H + .038, .040, .032, .046, cl(hair, 1, .30), 7)
    hands = HANDS[pose] if isinstance(pose, str) else pose
    for s, hnd in zip((-1, 1), hands):
        sh = (s * .118, .005, H - .085); hd = (hnd[0], hnd[1], H - .86 + hnd[2]); el = ((sh[0] + hd[0]) / 2 + s * .045, (sh[1] + hd[1]) / 2 + .03, (sh[2] + hd[2]) / 2 - .03)
        limb(sh, el, .046, .044, rc); limb(el, hd, .044, .050, rc); m.ball(*hd, .023, .025, .026, SKIN if not halo else (1.05, .93, .78, 2.5), 6)
def P(x, y, a=0, h=.95, z=FLOOR, lie=False, **k):
    group(lambda: figure(**k), (x, y, z + (.13 * h if lie else 0)), a * pi / 180, h, pitch=-pi / 2 if lie else 0)
def JESUS(x, y, a=0, h=1.0, z=FLOOR, risen=False, **k): P(x, y, a, h, z, robe='white' if risen else 'cream', mantle=None if risen else 'madder', hair='umber', halo=risen, **k)
ROBES = ['linen', 'indigo', 'ochre', 'umber', 'teal', 'plum', 'slate', 'sand', 'rust', 'rose']
def crowd(pts, h=.9, face=None, **k):
    for i, (x, y) in enumerate(pts):
        a = degrees(atan2(face[0] - x, -(face[1] - y))) if face else U(-180, 180); w = random.random() < .42
        P(x, y, a + U(-14, 14), h * U(.92, 1.05), robe=ROBES[(i * 7 + int(U(0, 3))) % 10], mantle=random.choice([None, *ROBES]), veil=random.choice(['linen', 'sand', 'rose', 'indigo', 'cream']) if w else random.choice([None, None, 'linen', 'ochre']), beard=not w, **{'pose': random.choice(['stand', 'stand', 'hold', 'open']), **k})
def staff(x, y, h=1.15, z=FLOOR): m.beam((x, y, z), (x + .03, y - .02, z + h), .022, .022, (.40, .22, .11, .3))
def torch(x, y, z=FLOOR, h=1.15):
    m.beam((x, y, z), (x, y, z + h), .026, .026, (.36, .20, .10, .3))
    flames(x, y, z + h - .02, .055, .26, 5)
def flames(x, y, z, r, h, n=13):     # separate tongues; the shader grades them from a red edge to a pale heart
    for i in range(n):
        a = i * 2.4; d = r * sqrt((i + .2) / n); H = h * (1.10 - .62 * d / r) * U(.80, 1.15); w = r * U(.24, .34); lean = U(-.5, .5) * r
        pr = [(0, .50), (.12, .95), (.28, 1.0), (.46, .74), (.64, .44), (.82, .19), (1, .0)]
        lathe([(z + H * t, w * s + 1e-4) for t, s in pr], (1.2, .5, .06, 2.2), 8, ey=1., off=lambda zz, a=a, d=d, H=H, lean=lean: (x + d * cos(a) * (1 - .45 * (zz - z) / H) + lean * ((zz - z) / H) ** 2, y + d * sin(a) * (1 - .45 * (zz - z) / H)))
def soldier(x, y, a, h=.95, z=FLOOR):   # iron cap, dark leather, spear
    P(x, y, a, h, z, robe='umber', mantle='char', pose='staff', beard=False); m.ball(x, y, z + .975 * h, .080 * h, .084 * h, .072 * h, (.55, .52, .50, .6), 11); m.ring(.098 * h, .03, .0, .018, (.50, .47, .45, .6), 20, x, y) if False else None
    q = a * pi / 180; u, v = x + .24 * cos(q) + .16 * sin(q), y + .24 * sin(q) - .16 * cos(q); staff(u, v, 1.45 * h, z); m.ball(u + .03, v - .02, z + 1.47 * h, .022, .012, .075, (.62, .60, .58, .6), 6)
def quadruped(c, L=.62, hgt=.44, head=.0, ears=.10, tail=True):
    m.ball(0, 0, hgt, .135, L * .52, .145, c, 9)
    for s in (-1, 1):
        for y in (-L * .34, L * .34): limb((s * .075, y, hgt - .05), (s * .075, y + .01, 0), .034, .022, c, 6)
        limb((s * .034, -L * .70, hgt + .29 + head), (s * .085, -L * .62, hgt + .30 + ears + head), .026, .010, c, 5)
    limb((0, -L * .42, hgt + .05), (0, -L * .72, hgt + .27 + head), .085, .058, c); m.ball(0, -L * .86, hgt + .25 + head, .052, .125, .062, c, 8)
    if tail: limb((0, L * .5, hgt + .06), (0, L * .60, hgt - .18), .018, .012, c, 5)
def donkey(x, y, a=0, s=1., c=(.45, .37, .32, .30), z=FLOOR): group(lambda: quadruped(c, ears=.12), (x, y, z), a * pi / 180, s)
def sheep(x, y, a=0, s=.62, z=FLOOR):
    def f():
        for i in range(9): m.ball(U(-.09, .09), U(-.20, .20), .33 + U(-.03, .05), .13, .14, .125, (.92, .86, .76, .30), 7)
        for q in (-1, 1):
            for y0 in (-.16, .16): limb((q * .08, y0, .25), (q * .08, y0, 0), .026, .02, (.30, .24, .21, .30), 5)
        m.ball(0, -.33, .40, .058, .10, .066, (.34, .27, .23, .30), 8)
    group(f, (x, y, z), a * pi / 180, s)
# ------------------------------------------------------------------------------------------------ backdrops
def big_house(x, y, s=1.9, z=.30, w=1., d=1., h=1.): group(lambda: m.house(0, 0, 0, w, d, h), (x, y, z), U(-.12, .12), s)
def bd_village(n=9, y0=4.4, s=1.8, gap=1.5):
    for j in range(n):
        x = (j - (n - 1) / 2) * 1.9 + U(-.4, .4)
        if abs(x) < gap: continue
        big_house(x, y0 + U(0, 1.6) + abs(x) * .12, s * U(.85, 1.15), .24, U(.8, 1.3), U(.8, 1.1), U(.7, 1.25))
def bd_street():      # houses down both sides, open in the middle
    for s in (-1, 1):
        for k in range(5): big_house(s * (3.5 + U(0, .5)), -2.2 + k * 1.95, 2.0, .24, 1, .95, U(.8, 1.25))
def bd_wall(y=4.6):    # a dressed-stone city wall with towers
    for k in range(-7, 8):
        for j in range(4): m.box(k * 1.05 + (j % 2) * .5, y, .24 + j * .42, 1.04, .5, .41, m.tint(m.stone, U(.82, 1.12)))
        for q in (-.25, .25): m.box(k * 1.05 + q, y - .1, 1.92, .26, .26, .24, m.tint(m.stone, U(.9, 1.1)))
    for k in (-5.2, 5.0, 0): 
        if k: m.box(k, y, .24, 1.5, 1.2, 2.9, m.tint(m.stone, 1.0)); [m.box(k + i * .5, y - .5, 3.14, .3, .25, .26, m.stone) for i in (-1, 0, 1)]
def bd_grove(n=10, y0=3.2, h=(1.8, 2.8), cyp=False):
    for j in range(n):
        x = U(-6, 6); y = y0 + U(0, 3); geo_woods(x, y, .30, U(*h), cyp)
def bd_palms():
    for x, y, h in ((-4.4, 3.2, 3.6), (-3.2, 4.6, 4.2), (3.6, 3.6, 3.9), (4.9, 4.7, 4.4), (5.6, 2.2, 3.4)): art.palm(x, y, .3, h)
def scatter(n=110, grass=120, dry=.3, clear=.5):
    for _ in range(n):
        x, y = U(-4.6, 4.6), U(-4.6, 3.4)
        if hypot(x, y * .8) < clear + 1: continue
        r = U(.014, .085); m.ball(x, y, .446, r, r * U(.6, 1.3), r * U(.3, .8), (*[v * U(.45, 1.05) for v in m.stone[:3]], .3), 5)
    for _ in range(grass):
        x, y = U(-4.8, 4.8), U(-4.6, 3.6)
        if hypot(x, y * .8) < clear + .7: continue
        for k in range(8):
            a = U(0, tau); u, v = x + U(-.12, .12), y + U(-.12, .12); h = U(.06, .24)
            m.mesh([(u, v, .42), (u + .02 * cos(a), v + .02 * sin(a), .42), (u + h * .5 * sin(a), v + h * .5 * cos(a), .46 + h)], (*[q * U(.7, 1.3) for q in ((.70, .55, .24) if random.random() < dry else (.36, .43, .17))], .3))
def mound(x, y, r, h, c=m.sand, z=.35): m.ball(x, y, z, r, r * .9, h, (*c[:3], 0), 12)
def ring_pts(n, r, a0=0, a1=360, ry=None, cx=0, cy=0, jit=.08): return [(cx + r * cos(radians(a0 + (a1 - a0) * (i + .5) / n)) + U(-jit, jit), cy + (ry or r) * sin(radians(a0 + (a1 - a0) * (i + .5) / n)) + U(-jit, jit)) for i in range(n)]
A = art
def tab(z=.891): return z
S = {}
def scene(f): S[f.__name__] = f; return f
@scene
def nativity():
    k = m.ball; m.ball = art.ball = lambda x, y, z, r, s, h, c, n=9: None if r > .12 and tuple(c[:3]) >= (.9,) and z > 1.1 and y > -.4 else k(x, y, z, r, s, h, c, n); A.nativity(); m.ball = art.ball = k
    m.ball(0, -.32, 1.17, .27, .13, .10, cl('white'), 14); m.ball(.27, -.32, 1.22, .085, .08, .085, SKIN, 10); [m.ball(-.16 + .1 * j, -.32, 1.185, .05, .137, .092, cl('linen'), 10) for j in range(4)]
    P(-.92, -.28, 62, .98, robe='indigo', mantle='indigo', veil='indigo', body='kneel', pose='pray', beard=False); P(.98, -.06, -52, 1.02, robe='umber', mantle='ochre', pose='staff'); staff(1.12, -.28)
    for x, y, a in ((-1.55, -1.35, 130), (-1.05, -1.75, 160), (1.5, -1.5, -140), (1.95, -1.0, -110)): sheep(x, y, a)
    P(1.72, -1.95, -160, .95, robe='rust', mantle='sand', veil='linen', pose='open'); P(-1.9, -1.9, 150, .9, robe='slate', veil='ochre', body='kneel', pose='pray'); donkey(1.0, .95, 200, .95); bd_village(9, 4.6, 1.8, 2.2); scatter()
@scene
def temple():
    A.temple(); P(-.05, -2.35, 0, .56, robe='cream', mantle='plum', veil='cream', pose='hold', hair='linen'); m.ball(0, -2.48, .81, .05, .035, .035, cl('white'), 8)
    P(.42, -2.45, -70, .52, robe='indigo', veil='indigo', beard=False, pose='pray'); P(.68, -2.28, -60, .55, robe='umber', mantle='ochre'); P(-.55, -2.35, 70, .5, robe='slate', veil='linen', beard=False, pose='up')
    crowd([(-1.5, -2.6), (-1.9, -2.2), (1.7, -2.5), (2.1, -2.0), (-2.5, -1.2), (2.6, -1.1)], .52, (0, -2.3))
    for s in (-1, 1):
        for k in range(9): A.col(s * 4.2, -3.4 + k * .95, .3, 1.7, .12)
        m.box(s * 4.2, .4, 2.0, .5, 8.6, .16, m.ivory)
    for k in range(-4, 5): A.col(k * .95, 4.6, .3, 1.9, .13)
    m.box(0, 4.6, 2.2, 9, .5, .18, m.ivory)
@scene
def egypt():
    A.egypt(); z = .47; donkey(.05, -1.88, 90, 1.05, z=z); P(.05, -1.80, 90, .82, z + .40, robe='indigo', mantle='indigo', veil='indigo', beard=False, body='sit', pose='hold'); m.ball(.22, -1.82, z + .86, .06, .05, .06, cl('white'), 8)
    P(.98, -1.98, 90, 1.0, z, robe='umber', mantle='ochre', veil='linen', pose='staff'); staff(1.18, -2.14, 1.2, z); mound(.4, -1.9, 1.9, .08)
    for x, y, s in ((-3.4, 9, 2.6), (1.2, 12.5, 3.6), (5.4, 10, 2.2)):
        m.mesh([v for q in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1)) for v in ((x + q[0] * s, y + q[1] * s, 0), (x + q[2] * s, y + q[3] * s, 0), (x, y, s * 1.25))], (.80, .62, .40, 0))
    bd_palms()
@scene
def town():
    A.town(); crowd([(-.75, -.7), (-.1, -.62), (1.0, -1.25), (1.4, -1.5), (-1.7, -.9)], .5); P(.35, -1.45, 10, .36, robe='cream', child=True, pose='open'); P(-1.0, -1.65, -20, .5, robe='indigo', veil='indigo', beard=False, pose='carry'); m.group = None
    P(.78, -1.72, 30, .53, robe='umber', mantle='ochre'); sheep(1.9, -1.2, 40, .4); sheep(2.15, -1.5, 90, .4); donkey(-2.0, -1.5, 120, .55)
    for j in range(11): a = j * .52 + .5; big_house(4.6 * cos(a), 4.6 * sin(a) + .5, U(1.0, 1.25), .32, 1, 1, U(.7, 1.1)); 
    bd_grove(8, 3.4, (1.1, 1.9)); scatter(90, 200)
@scene
def river():
    A.river(); JESUS(.10, -.28, 0, 1.0, .18, pose='pray'); P(-.46, -.18, 55, 1.02, .22, robe='umber', mantle='sand', pose='bless', hair='char')
    crowd([(-2.5, .5), (-2.9, -.1), (-2.75, -.9), (2.7, .6), (3.05, -.1), (2.8, -1.0), (3.3, .5), (-3.3, .6)], .95, (0, -.3)); bd_palms()
    for i in range(18): a = i * tau / 18; m.beam((0, .8, 3.05), (.05 * cos(a), .8, 3.05 + .02), .01, .01, m.light) if i == 0 else None
    group(lambda: [m.ball(0, 0, 0, .05, .13, .045, cl('white', 1, 2.5), 8)] + [m.mesh([(0, -.05, .01), (s * .34, .05, .12), (0, .08, .01), (0, .08, .01), (s * .34, .05, .12), (0, -.05, .01)], cl('white', 1, 2.5)) for s in (-1, 1)], (.12, -.25, 1.98))
@scene
def wild():
    geo.rockscape(); JESUS(0, -.5, 25, .62, pose='stand'); 
    for i in range(34): a = U(0, tau); r = U(3, 7); q = U(.1, .55); m.ball(r * cos(a), r * sin(a), .38, q, q * U(.7, 1.1), q * U(.4, 1.0), m.tint(m.sand, U(.7, 1.2)), 7)
    for i in range(9): x = (i - 4) * 2.3; [m.ball(x + U(-.7, .7), 7.5 + U(-1, 1), .2 + k * .55, 1.6 - k * .3, 1.3 - k * .2, .7, m.tint(m.sand, .8 + .1 * k), 8) for k in range(3)]
    scatter(240, 40, 1., .2)
@scene
def reedsbank():
    A.reedsbank(); mound(-.4, 1.4, 3.4, .28); P(-.95, .15, 78, 1.0, .5, robe='umber', mantle='sand', pose='point'); JESUS(1.35, .85, -72, .98, .52, pose='stand'); P(-1.55, .5, 85, .93, .5, robe='slate', veil='linen'); P(-1.75, -.05, 80, .95, .46, robe='rust', mantle='ochre'); bd_grove(6, 4.2); bd_palms()
@scene
def cana():
    A.cana(); JESUS(-2.35, .75, 75, 1.05, pose='bless'); P(-1.75, 1.25, 60, .95, robe='indigo', veil='indigo', beard=False); P(1.95, -.35, -95, 1.0, robe='linen', mantle='teal', pose='reach'); group(lambda: A.jar(0, 0, 0, .8), (1.55, -.42, 1.05), 0, 1, -.9); P(-1.95, -1.05, 60, .95, robe='sand', pose='carry'); A.jar(-2.02, -1.08, 1.42, .75)
    crowd([(-3.2, 2.7), (-2.3, 2.9), (-1.3, 3.1), (-.4, 3.0), (.5, 3.15), (1.4, 2.95), (2.4, 2.8), (3.2, 2.5)], .92, (0, 0), pose='up')
    for k in range(-5, 6): x = k * .75; z = 3.05 - .5 * cos(k * 1.05) * .4; m.ball(x, 1.9, z, .07, .07, .09, (2.6, 1.5, .5, 2), 6); m.beam((x, 1.9, z), (x + .75, 1.9, 3.05 - .5 * cos((k + 1) * 1.05) * .4), .012, .012, (.3, .2, .12, .3))
    bd_village(9, 5.0, 1.8, .2)
@scene
def orchard():
    A.orchard(); JESUS(0, .55, 0, 1.0, pose='open'); crowd(ring_pts(9, 1.25, 180, 375, 1.0, 0, .4), .9, (0, .55), body='sit', pose='hold'); bd_grove(14, 3.0); scatter(60, 260, .15); sheep(-3.0, -.4, 60); sheep(-3.4, .2, 100); sheep(3.2, -.6, -40)
@scene
def well():
    A.well(); JESUS(-1.18, .25, 78, 1.02, .62, body='sit', pose='reach'); P(1.28, .10, -80, 1.0, robe='rose', mantle='plum', veil='ochre', beard=False, pose='hold'); A.jar(1.15, -.08, .95, .55); bd_grove(6, 3.2); bd_village(7, 6.4, 1.8, 2.6); scatter(150, 120, .6)
@scene
def scroll():
    for s in (-1, 1):
        m.cyl(.98 * s, .121, .95, .13, 1.45, m.ivory, 20); [m.cyl(.98 * s, .121, z, .16, .05, m.gold, 20) for z in (.90, 2.40)]; [m.cyl(.98 * s, .121, z, .05, .16, m.bronze, 10) for z in (.74, 2.45)]; m.box(s * .72, .35, .45, .14, .19, .95, m.wood)
    m.box(0, .30, 1.36, 2.2, .5, .12, m.wood); m.box(0, .06, .98, 1.86, .03, 1.38, (.84, .72, .52, .3)); ink = (.16, .09, .05, .3)
    for c in range(3):
        for l in range(15):
            x, z = -.80 + c * .57, 2.24 - l * .082; e = x + .47
            while x < e:
                if random.random() < .16: x += .022; continue
                w, h = U(.012, .024), U(.026, .040); m.box(x + w / 2, .038, z + h, w, .008, .008, ink)
                if random.random() < .8: m.box(x + w, .038, z, .007, .008, h, ink)
                if random.random() < .4: m.box(x + .003, .038, z + U(0, .01), .006, .008, h * .7, ink)
                x += w + .011
    JESUS(0, -.62, 180, 1.0, pose=[(-.34, -.18, .80), (.34, -.18, .80)]); crowd([(-2.2, -1.6), (-1.5, -2.1), (-.7, -2.45), (.6, -2.5), (1.4, -2.15), (2.2, -1.65), (-2.7, -2.4), (-1.3, -3.0), (0, -3.25), (1.5, -3.05), (2.7, -2.5)], .9, (0, 0), body='sit', pose='hold')
    for s in (-1, 1): m.lantern(s * 1.45, -.4, .454, 1.1)
    for x in range(-3, 4): A.col(x * 1.45, 2.5, .3, 3.0, .17)
    m.box(0, 3.1, .3, 11, .4, 3.7, m.tint(m.stone, .9)); m.box(0, 2.5, 3.3, 10.5, .6, .3, m.ivory)
    for s in (-1, 1): m.box(s * 4.9, -.6, .3, .4, 7.6, 3.4, m.tint(m.stone, .85)); [A.col(s * 3.9, -3.4 + k * 1.6, .3, 3.0, .15) for k in range(4)]
@scene
def synagogue():
    A.synagogue(); JESUS(0, -.73, 0, .62, .774, pose='open'); crowd([(-.9, -1.35), (.9, -1.35)] + ring_pts(9, 2.3, 200, 340, 1.5, 0, -1.2), .56, (0, -.4)); bd_street(); bd_village(9, 5.4, 1.7, 0); scatter(60, 80)
@scene
def boat():
    A.boat(); JESUS(.62, 0, -55, .80, .72, pose=[(-.17, -.05, .46), (.10, -.44, .92)])
    for x, y, a, r, p in ((-.45, .1, -90, 'indigo', 'open'), (-.95, -.05, -60, 'rust', 'hold'), (-1.3, .06, -80, 'teal', 'face'), (.05, .16, -100, 'ochre', 'open'), (1.15, .05, 70, 'slate', 'hold'), (1.45, -.02, 80, 'umber', 'open')): P(x, y, a, .68, .70, robe=r, pose=p, body='sit' if p != 'open' else 'stand')
@scene
def hillside():
    mound(0, 2.2, 2.6, 1.15, m.sand, .25); JESUS(0, 1.15, 0, 1.0, 1.22, body='sit', pose='open'); pts = []
    for r, n in ((1.6, 9), (2.3, 13), (3.0, 17), (3.7, 20), (4.4, 22)): pts += ring_pts(n, r, 196, 344, r * .92, 0, .9, .12)
    crowd(pts, .85, (0, 1.2), body='sit', pose='hold'); crowd([(-2.2, 1.6), (2.2, 1.55), (-2.7, 1.0), (2.75, .95)], .95, (0, 1.1)); bd_grove(6, 4.0, (1.4, 2.2)); scatter(60, 420, .12, 1.2)
@scene
def gate():
    A.gate(); JESUS(-.05, -1.75, 90, .82, pose='reach'); 
    m.box(.72, -1.75, 1.02, .95, .36, .05, (.40, .24, .13, .3)); m.ball(.72, -1.75, 1.10, .45, .13, .09, cl('linen'), 10); m.ball(1.10, -1.75, 1.14, .07, .06, .07, SKIN, 8)
    for x, y in ((.30, -2.05), (.30, -1.45), (1.15, -2.05), (1.15, -1.45)): P(x, y, -90, .84, robe=random.choice(ROBES), mantle='umber', pose='carry')
    P(-.35, -2.25, 140, .8, robe='char', mantle='char', veil='char', beard=False, pose='face'); crowd([(.2, -.3), (-.25, .3), (.25, .9), (-.1, 1.5), (.4, 1.9), (1.7, -2.4), (2.0, -1.2), (-1.7, -2.5), (-1.9, -1.6)], .8, (0, -1.8))
    bd_wall(1.05) if False else None
    for s in (-1, 1):
        for k in range(5): [m.box(s * (2.1 + k * 1.0), .75, .24 + j * .4, .99, .5, .39, m.tint(m.stone, U(.8, 1.1))) for j in range(4)]
    bd_village(9, 5.0, 1.7, 0); scatter(80, 120)
@scene
def ridge():
    geo.rockscape(); 
    for x, y in ((-1.9, 1.5), (0.2, 2.2), (2.1, 1.7)): m.ball(x, y + .5, .7, 1.1, .8, 1.0, m.tint(m.stone, .85), 9); m.box(x, y - .32, .45, .56, .3, .72, (.05, .04, .04, .3)); A.arch(x, y - .4, 1.17, .28, .13, .3, m.ivory, 9)
    JESUS(-.55, -.75, 82, 1.0, pose='reach'); P(.62, -.62, -80, .98, robe='rust', body='kneel', pose='open'); crowd([(-1.5, -1.1), (-1.95, -.6), (-1.35, -.2)], .92, (.5, -.6)); scatter(160, 60, .8)
@scene
def loaves():
    A.loaves(); JESUS(0, 1.75, 0, 1.0, pose='up'); pts = []
    for r, n in ((2.6, 18), (3.3, 24), (4.0, 30), (4.7, 36), (5.4, 42)): pts += ring_pts(n, r, 125, 415, r * .95, 0, .3, .10)
    crowd(pts, .72, (0, 1), body='sit', pose='hold'); crowd([(-1.6, .3), (1.6, .35), (-1.2, -1.3), (1.2, -1.35)], .9, (0, 0), pose='hold'); scatter(30, 420, .1, 1.0)
@scene
def nets():
    A.nets(); mound(-3.1, .6, 2.6, .30); JESUS(-1.75, .45, -100, 1.0, .62, pose='reach')
    for x, y, a in ((-2.75, .05, 10), (-3.0, 1.1, 30), (-2.5, -.9, -10)): m.box(x, y, .66, .95, .42, .04, cl('sand')); P(x + .45, y, a + 80, .85, .70, robe=random.choice(ROBES), lie=True, pose='stand', body='stand')
    crowd([(-3.4, .5), (-3.3, -.5), (-3.7, 1.4), (-2.2, 1.5), (-2.9, 1.8)], .92, (-1.8, .4), z=.62); bd_palms()
@scene
def hills():
    random.seed(9); 
    for k in range(16):
        x, y = U(-3.4, 3.4), U(-1.2, 4.2)
        if abs(x) < .55 and y < 3: continue
        group(lambda: m.house(0, 0, 0, U(.9, 1.2), 1, U(.7, 1.3)), (x, y, .42), U(-.3, .3), 1.35)
    m.box(0, 3.7, .4, 2.1, 1.5, 1.5, (.30, .28, .29, 0)); [A.col(x, 2.8, .4, 1.6, .12) for x in (-.8, -.3, .3, .8)]; m.box(0, 2.8, 2.0, 2.3, .4, .2, (.34, .32, .33, 0)); JESUS(0, -1.55, 180, .8, pose='open'); scatter(160, 160, .7)
@scene
def coast():
    A.coast(); P(-.75, -.90, 20, .62, .72, robe='rust', pose='hold'); P(.55, -.9, -20, .62, .72, robe='teal', veil='linen', pose='point')
    for k in range(-6, 7):
        if abs(k) > 2: A.bank(k * .95, 1.6 + U(-.2, .4), .36, 1.1, m.sand); big_house(k * .95, 2.2 + U(0, .6), U(1.0, 1.35), .5, 1, 1, U(.8, 1.4))
    JESUS(1.35, .30, -60, .55, .78, pose='open'); P(1.02, .22, 70, .5, .78, robe='plum', veil='rose', beard=False, body='kneel', pose='pray')
@scene
def harbor():
    A.harbor()
    for s in (-1, 1): [m.box(s * (2.6 + k * 1.2), .5 + k * .3, .30, 1.18, 1.9, .6, m.tint(m.stone, U(.85, 1.1))) or big_house(s * (2.6 + k * 1.2), .9 + k * .3, 1.2, .9, 1, 1, U(.8, 1.4)) for k in range(4)]
    JESUS(-1.45, -.12, 0, .55, .92, pose='stand'); crowd([(-1.75, -.02), (-1.2, .05), (-1.62, .28), (1.5, 0), (1.8, .1)], .5, (0, -3), z=.92); P(0.3, -1.1, 90, .5, .60, robe='rust', pose='hold')
@scene
def arcades():
    random.seed(5)
    for k in range(9):
        y = -3.6 + k * 1.15
        for s in (-1, 1): A.col(s * 1.35, y, .42, 2.3, .15); A.col(s * 2.9, y, .42, 2.3, .15); m.box(s * 1.35, y + .57, 2.72, .32, 1.2, .16, m.ivory); m.box(s * 2.9, y + .57, 2.72, .32, 1.2, .16, m.ivory)
        for x in range(-2, 3): m.box(x * .5, y + .3, .425, .48, .56, .02, m.tint(m.stone, U(.85, 1.1))); m.box(x * .5, y + .87, .425, .48, .56, .02, m.tint(m.stone, U(.85, 1.1)))
    A.arch(0, 6.9, 2.3, 1.35, .3, .7, m.ivory, 15); [m.box(s * 1.7, 6.9, .4, .75, .9, 1.95, m.ivory) for s in (-1, 1)]; m.box(0, 6.9, 3.95, 4.3, .9, .35, m.ivory)
    JESUS(-.32, 1.2, 80, 1.0, pose=[(-.16, -.05, .47), (.03, -.34, .90)]); P(.34, 1.25, -80, .98, robe='ochre', mantle='umber', pose='open'); crowd([(-1.0, 2.1), (1.0, 2.2), (.2, 2.7), (-.6, 3.0), (.8, 3.3), (-2.0, 1.0), (2.1, .6), (-2.1, -.8)], .92, (0, 1.2))
@scene
def jetty():
    A.jetty(); 
    for k in range(6): m.box(.759, 1.9 + k * .34, .55, .954, .335, .085, m.tint(m.wood, U(.85, 1.25)))
    mound(.6, 4.6, 3.2, .32); JESUS(.75, .15, 180, .92, .64, pose='stand'); P(.95, .75, 180, .9, .64, robe='indigo'); P(.5, .95, 175, .9, .64, robe='rust', mantle='umber'); group(lambda: A.canoe(0, 0, 0, .75, True), (-1.0, -.9, .42), pi / 2 + .2); crowd([(.1, 4.0), (1.1, 4.1), (1.8, 4.3), (-.6, 4.5)], .85, (.7, 0), z=.62); bd_palms()
@scene
def cliff():
    A.cliff()
    for i in range(16): x = (i - 7.5) * .85; [m.ball(x + U(-.2, .2), 2.6 + U(-.3, .5) + k * .16, .5 + k * .95, .95, .75, .75, m.tint(m.sand, U(.72, 1.05)), 8) for k in range(5)]
    m.ball(-1.9, 2.0, 1.1, .75, .35, .85, (.05, .04, .045, .3), 10); JESUS(-.35, -1.35, 40, .62, pose='open'); P(.38, -1.5, -40, .62, robe='indigo', mantle='ochre', pose='point'); crowd(ring_pts(8, 1.15, 195, 345, .8, 0, -1.5), .58, (0, -1.4)); scatter(120, 160, .3)
@scene
def peak():
    for k, (r, h, z) in enumerate(((5.2, .9, .2), (3.7, .9, .75), (2.4, .85, 1.35), (1.35, .7, 1.95))): 
        for i in range(26 - k * 5): a = i * tau / (26 - k * 5) + k; m.ball(r * .62 * cos(a), r * .56 * sin(a) + .4, z, r * .34 * U(.8, 1.2), r * .34, h * U(.7, 1.05), m.tint(m.stone, U(.62, .95)), 7)
    m.cyl(0, .4, 1.9, 1.35, .72, m.tint(m.stone, .85), 14, .72)
    JESUS(0, .45, 0, .85, 2.75, risen=True, pose='open'); P(-.62, .55, 60, .72, 2.62, robe='linen', mantle='ochre', hair='linen', pose='open', halo=False); P(.62, .55, -60, .72, 2.62, robe='sand', mantle='slate', hair='linen', pose='open')
    for x, y, a, r in ((-.55, -.5, 160, 'indigo'), (0, -.72, 180, 'rust'), (.55, -.48, 200, 'teal')): P(x, y, a, .62, 2.36, robe=r, body='kneel', pose='face')
@scene
def border():
    A.floor() if False else None
    for i in range(10): x = -2.0 + i * .44 + U(-.08, .08); P(x, 1.7 + U(-.25, .35), U(-12, 12), .88, robe=['sand', 'linen', 'slate', 'umber'][i % 4], mantle=random.choice(['char', 'slate', 'umber']), veil='linen', pose=random.choice(['up', 'open', 'up', 'reach']))
    JESUS(-.25, -1.55, 180, 1.0, pose='bless'); P(.55, -1.8, 175, .95, robe='indigo', mantle='umber'); P(.95, -1.6, 185, .95, robe='rust'); 
    for y in range(-9, 14): m.box(U(-.06, .06) + y * .02, y * .42, .43, 1.35, .40, .03, m.tint(m.sand, U(.95, 1.25)))
    for x in (-3.4, 3.2): big_house(x, 3.4, 1.7, .3)
    big_house(-2.0, 5.2, 1.7, .3); big_house(1.6, 5.6, 1.8, .3); bd_grove(7, 3.6, (1.6, 2.6), True); scatter(140, 280, .35)
@scene
def bethesda():
    A.bethesda(); JESUS(-.45, -1.92, 75, .72, .46, pose='reach'); m.box(.42, -1.95, .50, .95, .34, .04, cl('madder')); P(.42, -1.95, -70, .66, .52, robe='ochre', body='sit', pose='open'); crowd([(-1.3, -1.95), (-1.8, -1.4), (1.6, -1.9), (1.95, -1.0), (-2.0, .3), (2.0, .8)], .62, (0, -1.5)); 
    for x, y in ((-1.0, 0), (.9, 0), (.2, 1.47)): P(x, y, 90, .6, .64, robe=random.choice(ROBES), lie=True)
    bd_wall(4.4); bd_village(9, 6.2, 1.6, 0)
@scene
def portico():
    random.seed(12)
    for k in range(-5, 6): [A.col(k * 1.15, y, .55, 2.75, .17) for y in (-1.2, 1.1)]
    m.box(0, 0, .42, 13.5, 3.6, .13, m.ivory); [m.box(0, y, 3.3, 13.2, .5, .22, m.ivory) for y in (-1.2, 1.1)]; [m.box(k * 1.15, 0, 3.5, .16, 3.0, .16, m.wood) for k in range(-5, 6)]; m.box(0, 1.95, .5, 13.5, .3, 3.1, m.tint(m.stone, 1.0))
    JESUS(0, .1, 0, 1.0, .55, pose='open'); crowd(ring_pts(12, 1.2, -28, 208, .72, 0, .12), .95, (0, .1), z=.55); crowd([(-3.2, .2), (3.0, -.1), (4.0, .4), (-4.2, 0)], .95, z=.55)
def wrap(x, y, a, z=FLOOR):   # strips of burial linen wound round the figure
    def bands():
        for k in range(8):
            h = .09 + .088 * k; t = .035 * (-1) ** k; n = 20; q = []
            for i in range(n + 1):
                z = h + t * cos(i * tau / n); r = np.interp(z, [0, .10, .25, .45, .60, .70, .78], [.172, .158, .140, .122, .120, .127, .122]) * 1.075; q.append((r * cos(i * tau / n), .82 * r * sin(i * tau / n) + .02 * z, z))
            for i in range(n): m.beam(q[i], q[i + 1], .012, .046, (.66, .55, .40, .30))
    group(bands, (x, y, z), a * pi / 180, .98)
@scene
def lazarus():
    for i in range(13): a = i * pi / 12; m.ball(1.75 * cos(a), .95, .46 + 1.75 * sin(a), .72, 1.6, .62, m.tint(m.stone, U(.6, .8)), 8)
    for i in range(9): a = i * pi / 8; m.ball(1.55 * cos(a), 2.3, .46 + 1.55 * sin(a), .7, .8, .6, m.tint(m.stone, .6), 8)
    m.ball(0, 3.0, 1.0, 1.6, .5, 1.6, m.tint(m.stone, .55), 9); A.arch(0, -.35, 1.45, .74, .26, .35, m.ivory, 13); [m.box(s * .87, -.35, .45, .27, .36, 1.02, m.ivory) for s in (-1, 1)]; m.box(0, 1.8, .45, 2.2, .7, .35, m.stone)
    P(.58, -1.0, 42, .98, robe='linen', veil='linen', pose='open', hair='char'); wrap(.58, -1.0, 42); JESUS(.1, -2.1, 180, 1.0, pose='reach'); P(-.85, -2.0, 160, .92, robe='plum', veil='plum', beard=False, pose='face'); P(-1.25, -1.55, 140, .92, robe='indigo', veil='indigo', beard=False, pose='up'); crowd([(1.2, -1.9), (1.7, -1.4), (1.1, -2.6), (-1.7, -2.5), (2.2, -2.2), (-.4, -3.0)], .92, (0, .3)); scatter(80, 160)
    group(lambda: m.cyl(0, 0, 0, .78, .2, m.tint(m.stone, .9), 24), (-1.45, -.62, 1.15), 0, 1, pi / 2)
    bd_grove(5, -8.5, (1.8, 2.6)); [big_house(x, -8.2, 1.7, .3) for x in (-4, -1.5, 1.6, 4.2)]
@scene
def retreat():
    random.seed(3)
    for k, (y, z, n) in enumerate(((1.6, .4, 5), (2.8, .85, 5), (4.0, 1.4, 4), (5.0, 2.0, 3))):
        m.box(0, y + .4, .2, 9 - k * 1.3, 1.3, z - .1, m.tint(m.sand, .9))
        for j in range(n): big_house((j - (n - 1) / 2) * 1.6 + U(-.2, .2), y, U(1.15, 1.4), z, 1, .9, U(.8, 1.2))
    JESUS(0, -1.6, 180, .72, pose='stand'); crowd([(-.45, -1.95), (.45, -2.0), (-.8, -2.4), (.05, -2.5), (.85, -2.55), (-.4, -2.95), (.45, -3.0)], .68, (0, 3)); torch(.3, -1.75, h=.85); [m.box(U(-.05, .05), -3.6 + k * .4, .43, 1.1, .38, .03, m.tint(m.sand, U(.9, 1.2))) for k in range(13)]; scatter(180, 120, .7, .6)
@scene
def jericho():
    A.jericho(); P(.36, -.38, 0, .62, 1.88, robe='teal', mantle='ochre', body='sit', pose='open'); JESUS(-.28, -1.35, 172, .85, pose=[(-.17, -.05, .46), (.10, -.30, .96)]); crowd([(-1.1, -1.5), (-1.5, -1.0), (.7, -1.7), (1.3, -1.3), (-.8, -2.1), (.1, -2.2), (1.8, -.9), (-2.0, -1.6)], .8, (0, -.5)); bd_street(); bd_palms(); scatter(60, 120)
@scene
def palms():
    A.palms(); donkey(.10, -.75, 0, 1.15); donkey(.72, -.35, 12, .80, (.60, .52, .44, .30)); P(-.45, -1.0, 20, .92, robe='indigo', mantle='umber', pose='reach'); P(1.25, -.6, -20, .92, robe='rust', veil='linen', pose='hold'); crowd([(-1.6, .4), (1.9, .5), (2.3, -.2)], .9, (0, -.6)); bd_village(9, 4.4, 1.6, 1.3); bd_palms(); scatter(80, 160)
@scene
def olivehill():
    mound(0, 0, 3.0, .35); JESUS(.55, -.4, 180, 1.0, .74, body='kneel', pose='face'); crowd([(-1.3, -1.2), (-1.8, -.7), (-1.0, -1.7), (1.9, -1.2)], .95, (.5, 3), z=.66)
    for x, y, h in ((-2.4, .6, 2.6), (2.6, .5, 2.4), (-3.3, -1.0, 2.2), (3.6, -.9, 2.5)): geo_woods(x, y, .55, h)
    donkey(-2.3, -1.3, 150, 1.0, z=.55); scatter(60, 260, .3)
@scene
def feast():
    random.seed(8)
    m.box(0, 0, .70, 4.4, 1.15, .10, m.wood); m.box(0, 0, .80, 4.45, 1.2, .02, (.93, .86, .72, .3)); [m.box(x, y, .45, .13, .13, .26, m.wood) for x in (-2, 0, 2) for y in (-.42, .42)]
    JESUS(0, .92, 0, 1.0, .50, body='sit', pose=[(-.22, -.34, .68), (.22, -.34, .68)]); xs = [-2.0, -1.45, -.95, -.5, .5, .95, 1.45, 2.0]
    for i, x in enumerate(xs[:3] + xs[-3:]): P(x, .95, 0 + (-x) * 14, .92, .50, robe=ROBES[i], mantle=ROBES[(i + 4) % 10], body='sit', pose='hold')
    for i, x in enumerate((-1.75, -.95, .95, 1.75)): P(x, -.95, 180 + x * 14, .92, .50, robe=ROBES[(i + 5) % 10], body='sit', pose='hold')
    for i, s in enumerate((-1, 1)): P(s * 2.65, 0, -90 * s * -1 if s < 0 else -90, .92, .50, robe=ROBES[(i + 8) % 10], mantle='umber', body='sit', pose='hold')
    for x in (-1.6, -.75, .75, 1.6): m.cyl(x, .05, .82, .17, .02, m.gold, 16); m.ball(x, .05, .87, .11, .10, .055, (.86, .54, .25, 0), 10)
    m.cyl(0, .22, .82, .09, .02, m.gold, 14); m.cyl(0, .22, .84, .025, .12, m.gold, 10); m.cyl(0, .22, .95, .05, .11, m.gold, 16, 1.9); m.cyl(0, .22, 1.055, .088, .006, m.red, 16); m.ball(-.28, .20, .87, .15, .11, .06, (.90, .58, .28, 0), 12); m.ball(.28, .20, .87, .15, .11, .06, (.90, .58, .28, 0), 12)
    for x in (-1.2, .42, 1.2): m.lantern(x, -.22, .82, .75)
    for x in (-3.4, 3.4): A.col(x, 1.9, .42, 2.6, .16); A.jar(x * .92, 1.2, .45, 1.5)
    for x in range(-2, 3): A.arch(x * 1.7, 2.7, 1.9, .55, .16, .35, m.stone, 11); 
    m.box(0, 3.2, .4, 10, .3, 3.2, m.tint(m.stone, .72)); [m.box(s * 4.4, .2, .4, .3, 6.2, 3.2, m.tint(m.stone, .72)) for s in (-1, 1)]; [m.lantern(x, 2.45, 1.95, 1.0) for x in (-3.0, 0, 3.0)]
    [m.box(-4 + j * .8, -3 + i * .8, .42, .78, .78, .025, m.tint(m.stone, U(.6, .8))) for i in range(8) for j in range(11)]
@scene
def valley():
    for s in (-1, 1):
        for i in range(13):
            y = -4 + i * .95
            for k in range(4): m.ball(s * (2.0 + .55 * k + U(-.15, .15)), y + U(-.3, .3), .35 + .42 * k, .72, .7, .55, m.tint(m.stone, U(.6, .95)), 7)
            if i % 3 == 0: geo_woods(s * 3.3, y, 1.7, U(1.4, 2.2))
    [m.ball(.0 + .5 * sin(i * .8), -4.4 + i * .5, .40, .55, .5, .06, (.42, .33, .24, .3), 9) for i in range(24)]
    JESUS(0, .2, 180, .95, pose='stand'); pts = [(-.45, -.45), (.4, -.6), (-.1, -1.1), (.55, -1.4), (-.55, -1.6), (.05, -2.0), (.6, -2.3), (-.45, -2.5), (.1, -2.9), (.5, -3.3), (-.4, -3.5)]
    crowd(pts, .9, (0, 9)); [torch(x, y) for x, y in ((.66, -.75), (-.8, -1.75), (.85, -2.45), (-.7, -3.3))]; A.arch(0, 5.4, 1.4, .8, .3, .6, m.ivory, 13)
@scene
def grove():
    for x, y, h in ((-2.3, 1.2, 2.9), (2.2, 1.7, 3.1), (-3.6, -.4, 2.7), (3.5, -.2, 2.9), (0.6, 4.2, 3.2), (-1.6, 3.9, 2.7), (4.8, 3.0, 3.0), (-4.8, 2.8, 2.8)): geo_woods(x, y, .42, h)
    A.bank(.05, 2.0, .5, 1.25, m.stone); JESUS(.0, 1.25, 180, 1.0, body='kneel', pose='pray'); 
    P(-1.05, -1.5, 100, .92, robe='indigo', mantle='umber', lie=True); P(1.25, -1.35, -80, .92, robe='rust', lie=True); P(.35, -2.15, 95, .92, robe='teal', mantle='ochre', lie=True); scatter(120, 260, .3, .3)
@scene
def fire():
    k = m.cyl; m.cyl = art.cyl = lambda x, y, z, r, h, c, *q: None if c is m.lamp and r > .15 else k(x, y, z, r, h, c, *q); A.fire(); m.cyl = art.cyl = k; flames(0, -.51, .74, .42, .84, 20); P(-1.25, -.75, 80, 1.0, robe='rust', mantle='umber', veil='umber', pose=[(-.10, -.34, .60), (.10, -.34, .60)]); P(1.2, -.9, -75, .95, robe='rose', mantle='plum', veil='linen', beard=False, pose='point'); P(1.1, .15, -40, .95, robe='slate', mantle='char'); P(-.9, .35, 40, .95, robe='ochre'); P(.35, .55, -10, .93, robe='linen', mantle='teal', pose=[(-.10, -.34, .60), (.10, -.34, .60)])
    A.arcade(2.6, 1.7, 5, 1.35); bd_village(9, 5.4, 1.7, 0)
@scene
def court():
    random.seed(2)
    for k in range(7):
        for s in (-1, 1): A.col(s * 1.75, -3.2 + k * 1.05, .42, 2.8, .16); m.box(s * 2.5, -3.2 + k * 1.05, .9, .05, .62, 1.9, m.red); m.lantern(s * 1.45, -3.2 + k * 1.05, .42, .9)
    [m.box(0, -3.6 + k * .3, .43, 1.15, .29, .02, m.red) for k in range(22)]; [m.box(s * .6, -3.6 + k * .3, .45, .04, .3, .015, m.light) for k in range(22) for s in (-1, 1)]
    for k in range(4): m.box(0, 3.1 + k * .25, .42 + k * .12, 3.0 - k * .25, 1.4, .13, m.ivory)
    m.box(0, 3.95, .9, .8, .6, .45, m.gold); m.box(0, 4.25, .9, .8, .12, 1.5, m.red); m.box(0, 5.0, .42, 5, .2, 3.4, m.tint(m.stone, .8)); [m.box(s * 1.2, 4.85, 1.0, .7, .05, 2.2, m.red) for s in (-1, 1)]
    P(0, 3.72, 0, .95, .98, robe='plum', mantle='madder', body='sit', pose='open'); JESUS(0, 1.55, 180, 1.0, pose='pray'); [soldier(s * .75, 1.35, 180, 1.0) for s in (-1, 1)]; crowd([(-1.2, 2.7), (1.2, 2.7), (-1.25, .4), (1.25, .2)], .95, (0, 1.5))
@scene
def trial():
    A.trial(); P(0, .18, 0, .85, 1.32, robe='white', mantle='plum', body='sit', pose='point', beard=False); JESUS(.0, -.95, 180, .92, .47, pose='pray'); [soldier(s * .55, -.95, 180, .92, .47) for s in (-1, 1)]
    crowd(ring_pts(20, 2.7, 195, 345, 2.0, 0, -1.4, .2), .85, (0, 0), pose='open'); bd_wall(4.0); [m.box(-4.5 + j * .75, -4 + i * .75, .42, .73, .73, .02, m.tint(m.stone, U(.8, 1.05))) for i in range(9) for j in range(13)]
@scene
def cross():
    mound(0, .4, 3.4, .62, m.sand, .2)
    for i in range(46): a = i * 2.4; r = sqrt(random.random()) * 3.0; m.ball(r * cos(a), .4 + r * .85 * sin(a), .62 - .05 * r, U(.2, .5), U(.2, .5), U(.12, .34), m.tint(m.stone, U(.5, .85)), 7)
    W = (.30, .16, .085, 0)
    for x, y, h, w in ((0, 0, 3.0, .15), (-1.55, .55, 2.35, .11), (1.55, .55, 2.35, .11)): m.box(x, y, .55, w, w * .9, h, W); m.box(x, y - .02, .55 + h * .74, h * .52, w, w, W)
    m.box(0, -.10, .55 + 2.66, .42, .05, .20, m.ivory); P(-.75, -.85, 160, .85, .72, robe='indigo', veil='indigo', beard=False, pose='pray'); P(-1.05, -.6, 150, .88, .72, robe='slate', mantle='umber'); P(.85, -.95, 195, .82, .70, robe='plum', veil='plum', beard=False, body='kneel', pose='face'); soldier(1.9, -.5, 200, .9, .60)
@scene
def tomb():
    for i in range(15): a = i * pi / 14; m.ball(1.9 * cos(a), .8, .46 + 1.95 * sin(a), .78, 1.7, .66, m.tint(m.stone, U(.72, .95)), 8)
    for i in range(9): a = i * pi / 8; m.ball(1.5 * cos(a), 2.4, .46 + 1.5 * sin(a), .75, .8, .65, m.tint(m.stone, .75), 8)
    m.ball(0, 3.3, 1.0, 1.7, .5, 1.7, m.tint(m.stone, .7), 9); A.arch(0, -.55, 1.40, .72, .26, .35, m.ivory, 13); [m.box(s * .85, -.55, .45, .27, .36, .97, m.ivory) for s in (-1, 1)]; m.box(0, 2.2, .45, 2.3, .75, .42, m.stone); m.ball(-.35, 2.1, .92, .42, .16, .06, cl('white'), 9); m.ball(.55, 2.1, .93, .16, .13, .07, cl('white'), 8)
    m.box(0, -1.02, .40, 5.2, .5, .06, m.tint(m.stone, .8)); [geo_woods(x, y, .4, h) for x, y, h in ((-3.2, -2.0, 2.4), (3.4, -2.6, 2.6), (-2.2, -6.0, 2.4), (1.4, -7.0, 2.6), (4.0, -5.5, 2.2))]; scatter(60, 260, .1, 1.0)
    P(-.55, -4.6, 175, .9, robe='indigo', veil='indigo', beard=False, pose='hold'); P(.1, -4.9, 180, .9, robe='rose', veil='linen', beard=False, pose='hold'); P(.65, -4.7, 185, .9, robe='plum', veil='plum', beard=False, pose='hold')
@scene
def stone():
    v = []
    group(lambda: [m.cyl(0, 0, 0, .92, .24, m.tint(m.stone, 1.0), 40), m.ring(.70, .05, .24, .02, m.tint(m.stone, .8), 40), m.cyl(0, 0, .24, .16, .03, m.tint(m.stone, .75), 20)], (0, -.98, 1.38), 0, 1, pi / 2)
@scene
def garden():
    A.garden(); JESUS(.55, .35, -60, 1.0, risen=True, pose='open'); P(-.55, -.30, 110, .95, robe='rose', mantle='plum', veil='rose', beard=False, pose='reach'); bd_grove(9, 3.2, (1.8, 2.8))
    for _ in range(150):
        a = U(0, tau); r = U(1.0, 4.4); x, y = r * cos(a), r * sin(a); h = U(.10, .28); m.beam((x, y, .43), (x, y, .43 + h), .008, .008, (.30, .40, .16, .3)); m.ball(x, y, .45 + h, .035, .035, .026, random.choice([(.85, .14, .12, .3), (.95, .90, .82, .3), (.90, .62, .18, .3), (.62, .30, .62, .3)]), 6)
    scatter(30, 300, .05, .6)
@scene
def supper():
    random.seed(4)
    m.box(0, 0, .80, 1.9, 1.0, .09, m.wood); [m.box(x, y, .45, .12, .12, .36, m.wood) for x in (-.8, .8) for y in (-.38, .38)]; JESUS(0, .72, 0, 1.0, .52, risen=True, body='sit', pose=[(-.17, -.36, .66), (.21, -.38, .94)]); m.ball(-.17, .34, .99, .085, .07, .045, (.80, .52, .27, .3), 10); m.ball(.21, .31, 1.29, .085, .06, .05, (.80, .52, .27, .3), 10)
    P(-1.22, .0, 85, .95, .52, robe='indigo', mantle='umber', body='sit', pose='open'); P(1.22, .0, -85, .95, .52, robe='rust', mantle='ochre', body='sit', pose='face'); m.cyl(-.5, -.05, .89, .2, .02, m.gold, 16); A.jar(.5, .1, .89, .7); m.lantern(-.62, .28, .89, .8); m.lantern(.68, -.25, .89, .7)
    m.box(0, 2.2, .4, 6, .3, 2.9, m.tint(m.stone, .9)); [m.box(s * 2.9, 0, .4, .3, 4.6, 2.9, m.tint(m.stone, .85)) for s in (-1, 1)]; [m.box(s * 2.0, -2.35, .4, 2.0, .3, 2.9, m.tint(m.stone, .95)) for s in (-1, 1)]; A.arch(0, -2.35, 1.9, 1.0, .25, .3, m.ivory, 13); m.box(0, -2.35, 3.05, 6, .3, .28, m.tint(m.stone, .95)); [m.box(-2.6 + j * .75, -2 + i * .75, .42, .73, .73, .02, m.tint(m.stone, U(.75, .95))) for i in range(6) for j in range(8)]; A.jar(-2.2, 1.7, .45, 1.4); A.jar(2.3, 1.6, .45, 1.1); scatter(40, 120, .4, 2.4)
@scene
def door():
    random.seed(4)
    m.box(-2.6, -1.9, .4, 3.2, .35, 3.4, m.tint(m.stone, .9)); m.box(2.6, -1.9, .4, 3.2, .35, 3.4, m.tint(m.stone, .9)); A.arch(0, -1.9, 1.95, .98, .28, .38, m.ivory, 15); m.box(0, -1.9, 3.2, 8.4, .35, .6, m.tint(m.stone, .9))
    JESUS(0, .45, 0, 1.02, risen=True, pose='open'); crowd(ring_pts(10, 1.75, -10, 190, 1.35, 0, .35), .93, (0, .4), pose='open'); m.box(0, 3.0, .4, 8.4, .3, 3.2, m.tint(m.stone, .8)); [m.box(s * 4.1, .5, .4, .3, 5.2, 3.2, m.tint(m.stone, .75)) for s in (-1, 1)]; [m.lantern(x, 2.6, 1.7, 1.1) for x in (-2.6, -1.0, 1.0, 2.6)]; [m.box(-3.6 + j * .75, -1.5 + i * .75, .42, .73, .73, .02, m.tint(m.stone, U(.7, .9))) for i in range(6) for j in range(11)]
def leaf(s):
    def f():
        for j in range(6): m.box(s * (.08 + j * .157), 0, .45, .15, .09, 2.45 if j < 4 else 2.2, m.tint(m.wood, U(.9, 1.25)))
        for h in (.85, 1.6, 2.3): m.box(s * .47, -.06, h, .88, .05, .07, m.bronze)
        m.box(s * .10, -.09, 1.45, .06, .06, .28, m.gold)
    return f
@scene
def doorL(): group(leaf(-1), (0, -1.95, 0))
@scene
def doorR(): group(leaf(1), (0, -1.95, 0))
@scene
def shore():
    mound(0, 2.6, 5.2, .34, m.sand, .22); 
    for i in range(30): a = i * tau / 30; m.ball(.30 * cos(a), 1.5 + .28 * sin(a), .58, .07, .07, .06, m.tint(m.stone, U(.5, .8)), 6)
    for i in range(9): a = i * 2.4; m.beam((.26 * cos(a), 1.5 + .26 * sin(a), .56), (-.06 * cos(a), 1.5 - .06 * sin(a), .78), .05, .05, m.wood)
    flames(0, 1.5, .62, .20, .50, 15); JESUS(-.62, 1.75, 40, 1.0, .56, risen=True, pose='open'); [m.ball(.62 + .16 * k, 1.35 + .05 * k, .62, .05, .13, .035, (.45, .55, .62, 1), 9) for k in range(2)]; [m.ball(.55 + .2 * k, 1.65, .64, .10, .09, .06, (.88, .56, .26, 0), 9) for k in range(2)]
    group(lambda: A.canoe(0, 0, 0, .95, True), (.4, -1.7, .42), .25); [P(x, y, a, .75, .66, robe=r, pose=p) for x, y, a, r, p in ((-.45, -1.95, 170, 'indigo', 'open'), (.95, -1.6, 180, 'teal', 'hold'), (1.35, -1.45, 190, 'ochre', 'point'), (-.95, -2.05, 170, 'slate', 'hold'))]; P(-.9, .15, 165, .85, .25, robe='rust', mantle='umber', pose='open'); bd_palms(); bd_grove(6, 4.4)
@scene
def summit():
    mound(0, 1.2, 3.6, 1.25, m.sand, .15); mound(0, 1.6, 1.7, .55, m.stone, 1.0); JESUS(0, 1.35, 0, 1.0, 1.50, risen=True, pose='up'); crowd(ring_pts(11, 1.75, 185, 355, 1.55, 0, 1.0, .06), .92, (0, 1.3), z=1.02, pose='stand'); bd_grove(6, 4.4, (1.2, 2.0)); scatter(120, 300, .2, 1.6)
@scene
def blessing():
    mound(0, .5, 4.0, .55, m.sand, .2); crowd(ring_pts(11, 1.7, 160, 380, 1.4, 0, .3, .08), .92, (0, .6), z=.68, pose='open'); [geo_woods(x, y, .5, h) for x, y, h in ((-3.3, 1.8, 2.7), (3.3, 2.0, 2.9), (-4.2, -.4, 2.4), (4.3, -.2, 2.6), (.4, 4.4, 2.8))]; scatter(60, 300, .15, .8)
@scene
def rising(): JESUS(0, .7, 0, 1.0, .72, risen=True, pose='open')
def build(f):
    random.seed(100 + sum(map(ord, f.__name__))); m.lst = []; m.floor = art.floor = lambda: None; art.pool = lambda: None; art.tree = m.tree = geo_woods; f()
    a = np.concatenate(m.lst).reshape(-1, 3, 10); keep = (a[:, 0, 9] >= 0) & (a[:, :, 2].max(1) > .12)
    n = f.__name__
    if n == 'nativity': keep &= ~((a[:, 0, 9] == 2) & (a[:, :, 2].mean(1) > 2.1))
    a = a[keep]; d = np.column_stack((a[:, :, :3].reshape(-1, 9) * 2000, a[:, 0, 6:10] * 4000)); assert np.abs(d).max() < 32767, (n, np.abs(d).max(0))
    return base64.b64encode(gzip.compress(np.round(d).astype('<i2').tobytes(), 5, mtime=0)).decode(), len(a)
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
res = json.load(open(OUT)) if only else {}
for n, f in S.items():
    if only and n not in only: continue
    res[n], c = build(f); print(n, c, end='; ')
json.dump(res, open(OUT, 'w')); print()
