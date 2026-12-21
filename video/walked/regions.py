"""First-century regions, c. AD 30 (approximate; frontiers after Josephus, War 3.3, and standard atlases).
Usage: regions.py CODEX_SOURCE_DIR S2_DIR OUTDIR
Writes regions.png (R=region index*20, G=distance to frontier, B=distance to river, 0..6 km), regions.json (frontier polylines on land),
and the graded land/jeru/lake jpgs."""
import sys, json, gzip, base64, numpy as np, cv2
from scipy.ndimage import distance_transform_edt as edt
src, s2, out = sys.argv[1:4]
R = {  # shared vertices are repeated exactly so that neighbours meet
 1: ('GALILEE', '#19f0b4', [(35.17,33.06),(35.30,33.09),(35.45,33.07),(35.618,33.04),'J',(35.619,32.889),(35.64,32.85),(35.60,32.76),(35.575,32.70),(35.55,32.63),(35.46,32.60),(35.40,32.57),(35.30,32.56),(35.20,32.60),(35.12,32.65),(35.13,32.74),(35.17,32.83)]),
 2: ('SAMARIA', '#b77dff', [(34.60,32.62),(34.93,32.62),(35.12,32.65),(35.20,32.60),(35.30,32.56),(35.40,32.57),(35.42,32.42),(35.55,32.36),'J',(35.53,32.08),(35.45,32.07),(35.30,32.05),(35.15,32.05),(35.0,32.10),(34.85,32.20),(34.5,32.22)]),
 3: ('JUDEA', '#ffc02e', [(34.5,32.22),(34.85,32.20),(35.0,32.10),(35.15,32.05),(35.30,32.05),(35.45,32.07),(35.53,32.08),'J',(35.55,31.76),(35.47,31.62),(35.45,31.46),(35.39,31.46),(35.20,31.52),(35.05,31.55),(34.90,31.62),(34.65,31.75),(34.4,31.85)]),
 4: ('IDUMEA', '#ff6a3d', [(34.4,31.85),(34.65,31.75),(34.90,31.62),(35.05,31.55),(35.20,31.52),(35.39,31.46),(35.45,31.46),(35.45,31.25),(35.38,31.12),(34.1,31.12),(34.1,31.6)]),
 5: ('PEREA', '#ff4fa3', [(35.56,32.33),(35.70,32.34),(35.78,32.2),(35.80,32.05),(35.78,31.90),(35.76,31.75),(35.74,31.60),(35.70,31.50),(35.50,31.47),(35.50,31.62),(35.55,31.76),'K',(35.53,32.08)]),
 6: ('DECAPOLIS', '#35a8ff', [(35.40,32.57),(35.46,32.60),(35.55,32.63),(35.575,32.70),(35.60,32.76),(35.64,32.85),(35.80,32.86),(36.05,32.80),(36.27,32.62),(36.27,32.1),(36.12,31.85),(35.78,31.90),(35.80,32.05),(35.78,32.2),(35.70,32.34),(35.56,32.33),(35.55,32.36),(35.42,32.42)]),
 7: ('TETRARCHY OF PHILIP', '#c6f02c', [(35.619,32.889),(35.64,32.85),(35.80,32.86),(36.05,32.80),(36.27,32.62),(36.6,32.9),(36.6,33.25),(35.85,33.32),(35.72,33.30),(35.63,33.15),(35.618,33.04),'J']),
 8: ('PHOENICIA', '#ff7ad9', [(34.60,32.62),(34.93,32.62),(35.12,32.65),(35.13,32.74),(35.17,32.83),(35.17,33.06),(35.30,33.09),(35.45,33.07),(35.618,33.04),(35.63,33.15),(35.72,33.30),(35.62,33.46),(35.60,33.80),(34.6,33.80)]),
 9: ('NABATAEA', '#ffa071', [(35.50,31.47),(35.70,31.50),(35.74,31.60),(35.76,31.75),(35.78,31.90),(36.12,31.85),(36.6,31.95),(36.6,31.0),(35.40,31.0),(35.45,31.25),(35.45,31.46)]),
}
X0, X1, Y0, Y1 = -113.016, 94.18, -122.287, 166.755      # same box as the "land" mosaic
W, H = 4096, round(4096 * (Y1 - Y0) / (X1 - X0)); SC = W / 2600; k = W / (X1 - X0)
km = lambda p: ((p[0] - 35.35) * 94.18, (p[1] - 32.25) * 111.17)
px = lambda q: ((np.asarray(q, 'f') - [X0, 0]) * [k, 0] + (np.asarray([0, Y1], 'f') - np.asarray(q, 'f') * [0, 1]) * [0, k])
feat = json.load(open(src + '/features.json'))
riv = [np.array(r, 'f') for r in feat['rivers']]
# the source river is a ruler line south of Lake Hula: surveyed bends (Hula, Jacob's Ford, Arik Bridge, the mouth) instead
i0 = min(range(len(riv)), key=lambda i: np.hypot(*(riv[i][-1] - km((35.599, 32.9))))); hula = [(35.600,33.165),(35.606,33.12),(35.611,33.07),(35.618,33.04),(35.628,33.01),(35.624,32.985),(35.614,32.955),(35.611,32.935),(35.618,32.91),(35.619,32.889)]
riv[i0] = np.r_[riv[i0][riv[i0][:, 1] > km((0, 33.18))[1]], np.array([km(q) for q in hula], 'f')]
def smooth(r, w=.55):   # resample at 60 m and average over ~w km, ends kept
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(r, axis=0).T))]; t = np.arange(0, d[-1], .06); p = np.stack([np.interp(t, d, r[:, j]) for j in (0, 1)], 1); n = int(w / .06) | 1
    return p if len(p) < 2 * n else np.stack([np.convolve(np.pad(p[:, j], n // 2, 'edge'), np.ones(n) / n, 'valid') for j in (0, 1)], 1).astype('f')
gal = np.array(json.load(open(src + '/galilee.json')), 'f')
def mouth(r):   # run the river into the lake where it stops short
    for e in (0, -1):
        g = np.hypot(*(gal - r[e]).T); j = int(g.argmin())
        if .05 < g[j] < 2.5: r = np.r_[gal[j:j + 1], r] if e == 0 else np.r_[r, gal[j:j + 1]]
    return r
riv = [smooth(mouth(r)) for r in riv]
near = lambda q: min(((np.hypot(*(r - q).T).min(), i, int(np.hypot(*(r - q).T).argmin())) for i, r in enumerate(riv)))
def along(a, b):  # follow the Jordan between two frontier points
    a, b = km(a), km(b); ia = near(np.array(a)); ib = near(np.array(b)); r = riv[ia[1]]
    if ia[1] != ib[1]: print('river split', ia, ib); return []
    i, j = ia[2], ib[2]; return [tuple(p) for p in (r[i:j + 1] if i <= j else r[j:i + 1][::-1])]
idx = np.zeros((H, W), 'uint8'); polys = {}
for n, (name, col, pts) in R.items():
    P = []
    for i, p in enumerate(pts):
        if isinstance(p, str): P += along(pts[i - 1], pts[(i + 1) % len(pts)])
        else: P.append(km(p))
    polys[n] = P
    cv2.fillPoly(idx, [np.round(px(P) * 16).astype('int32')], n, shift=4)
# natural wander so that hand-set vertices do not read as ruler lines
rng = np.random.default_rng(4); disp = []
for _ in range(2):
    a = sum(cv2.resize(rng.standard_normal((int(H / SC) // s, int(W / SC) // s)).astype('f'), (W, H), interpolation=cv2.INTER_CUBIC) * w * SC for s, w in ((150, 9), (60, 4), (24, 1.6))); disp.append(a)
rd = np.ones((H, W), 'uint8')
for r in riv: cv2.polylines(rd, [np.round(px(r) * 16).astype('int32')], False, 0, 2, cv2.LINE_AA, 4)
rdist = edt(rd) / k
damp = np.clip(rdist / 6, 0, 1).astype('f')              # keep the river frontier on the river
gx, gy = np.meshgrid(np.arange(W, dtype='f'), np.arange(H, dtype='f'))
idx = cv2.remap(idx, gx + disp[0] * damp, gy + disp[1] * damp, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
# close pin-holes left where displaced neighbours part
hole = idx == 0; ii = edt(hole, return_distances=False, return_indices=True); idx = idx[ii[0], ii[1]]
# land mask from the elevation grids (low bit = water)
land = np.ones((H, W), bool)
for (gx0, gy0, w, h, d, s) in json.load(open(src + '/heights.json'))[:2]:
    a = (np.frombuffer(gzip.decompress(base64.b64decode(s)), '<u2').reshape(h, w) & 1).astype('f')
    ys, xs = np.mgrid[0:H, 0:W]; qx = X0 + (xs + .5) / k; qy = Y1 - (ys + .5) / k
    u = ((qx - gx0) / w / d + .5) * w - .5; v = ((qy - gy0) / h / d + .5) * h - .5
    wet = cv2.remap(a, u.astype('f'), v.astype('f'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=-1)
    land = np.where(wet >= 0, wet < .5, land)
wet = cv2.morphologyEx((~land).astype('uint8'), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)))
n_, l_, st, _ = cv2.connectedComponentsWithStats(wet); big = np.isin(l_, [i for i in range(1, n_) if st[i, 4] > 9000 * SC * SC])   # sea, Galilee, Dead Sea
big = cv2.dilate(big.astype('uint8'), np.ones((15, 15))) > 0
land = ~(big & ~land)
lk = np.zeros((H, W), 'uint8'); cv2.fillPoly(lk, [np.round(px(gal) * 16).astype('int32')], 1, shift=4)
x0, y0 = px(gal.min(0)); x1, y1 = px(gal.max(0)); bx = (slice(int(y1) - 40, int(y0) + 40), slice(int(x0) - 40, int(x1) + 40)); land[bx] = lk[bx] == 0   # surveyed lake outline
lab = np.where(land, idx, 0)
best = np.full((H, W), -1, 'f'); lab2 = lab.copy()                    # round pixel steps: strongest blurred label wins
for n in range(10):
    b = cv2.GaussianBlur((lab == n).astype('f'), (0, 0), 2.6); q = b > best; best[q] = b[q]; lab2[q] = n
lab = lab2; water = lab == 0; sea = cv2.GaussianBlur((edt(water) - edt(~water)).astype('f'), (0, 0), 1.5) / k   # signed km, + in the water
edge = np.zeros((H, W), bool)
edge[:, 1:] |= lab[:, 1:] != lab[:, :-1]; edge[1:] |= lab[1:] != lab[:-1]
d = edt(~edge) / k; d = cv2.GaussianBlur(d.astype('f'), (0, 0), 1.4); d = np.maximum(0, d - .045)
im = np.dstack([np.clip((cv2.GaussianBlur(rdist.astype('f'), (0, 0), 1.0)) / 6 * 255, 0, 255), np.clip(d / 6 * 255, 0, 255), lab * 20., np.clip(150 + sea * 200, 45, 255)]).round().astype('uint8')
cv2.imwrite(out + '/regions.png', im)
J = {}
for n, (name, col, _) in R.items():
    cs, _ = cv2.findContours((lab == n).astype('uint8'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cs = [c[:, 0].astype('f') for c in cs if len(c) > 300 * SC]; o = []
    for c in cs:
        c = np.stack([np.convolve(np.r_[c[-12:, j], c[:, j], c[:12, j]], np.ones(25) / 25, 'valid') for j in (0, 1)], 1)[::5]
        c = c[(c[:, 0] > 4) & (c[:, 0] < W - 5) & (c[:, 1] > 4) & (c[:, 1] < H - 5)]
        o.append([[round(float(X0 + (a + .5) / k), 2), round(float(Y1 - (b + .5) / k), 2)] for a, b in c])
    J[n] = dict(name=name, col=col, rings=o)
json.dump(J, open(out + '/regions.json', 'w'), separators=(',', ':'))
print({v['name']: [len(r) for r in v['rings']] for v in J.values()})
# grade: recover blown desert, warm relief, clean greens, deep teal water
def grade(n, q):
    a = cv2.imread(f'{s2}/{n}_raw.png').astype('f')[:, :, ::-1] / 255
    a = a ** 1.28; l = a @ np.array([.3, .59, .11], 'f'); a = l[..., None] + (a - l[..., None]) * 1.0
    l2 = l / (1 + .95 * l) * 1.42; a = a * (l2 / np.maximum(l, .02))[..., None]
    grey = np.clip(1 - (a.max(2) - a.min(2)) / .16, 0, 1)[..., None] * (a[..., 2] < a[..., 0] + .04)[..., None]  # towns -> earth tone
    a = a * (1 - .55 * grey) + (l2[..., None] * np.array([1.0, .80, .58], 'f')) * .55 * grey
    cv2.imwrite(f'{out}/{n}.jpg', (np.clip(a, 0, 1) * 255).astype('uint8')[:, :, ::-1], [1, 90])
if '--regions' not in sys.argv: [grade(n, 90) for n in ('land', 'jeru', 'lake')]
prev = cv2.resize(cv2.imread(out + '/land.jpg'), (W, H)); c = np.zeros((H, W, 3), 'f')
for n, (_, col, _) in R.items(): c[lab == n] = [int(col[i:i + 2], 16) for i in (5, 3, 1)]
g = np.exp(-d / 1.2)[..., None] * (lab > 0)[..., None]; prev = prev * (1 - .75 * g) + c * .75 * g; cv2.imwrite(out + '/prev.jpg', cv2.resize(prev, (1000, H * 1000 // W)))
