"""land.py WORKDIR : satellite + elevation for the 3D land behind the thumbnail.
Writes WORKDIR/tex.jpg (graded Sentinel-2 with glowing AD 30 frontiers) and WORKDIR/dem.png (heights). Needs features.json and regions.py (the film's) in WORKDIR."""
import sys, re, json, math, os, subprocess, concurrent.futures as cf, numpy as np, cv2
D = sys.argv[1]; os.makedirs(D + '/t', exist_ok=True)
W_, E_, S_, N_ = 34.0, 36.5, 31.1, 33.75; W = 4096; H = round(W * (N_ - S_) * 111.17 / ((E_ - W_) * 94.18))
tx = lambda lon, z: (lon + 180) / 360 * 2**z
ty = lambda lat, z: (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / math.pi) / 2 * 2**z
def mosaic(kind, z):
    x0, x1, y0, y1 = int(tx(W_, z)), int(tx(E_, z)), int(ty(N_, z)), int(ty(S_, z)); jobs = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
    def get(j):
        f = f'{D}/t/{kind}_{z}_{j[0]}_{j[1]}'
        u = f'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{j[1]}/{j[0]}.jpg' if kind == 's2' else f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{j[0]}/{j[1]}.png'
        for _ in range(5):
            if os.path.exists(f) and cv2.imread(f) is not None: return
            subprocess.run(['curl', '-s', '-f', '-m', '30', '-o', f, u])
        raise SystemExit('missing ' + u)
    with cf.ThreadPoolExecutor(12) as ex: list(ex.map(get, jobs))
    m = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256, 3), 'uint8')
    for x, y in jobs: m[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = cv2.imread(f'{D}/t/{kind}_{z}_{x}_{y}')
    X, Y = np.meshgrid(((tx(np.linspace(W_, E_, W), z) - x0) * 256).astype('f'), ((ty(np.linspace(N_, S_, H), z) - y0) * 256).astype('f'))
    if kind != 's2': m = m[..., 2] * 256. + m[..., 1] + m[..., 0] / 256. - 32768; m = m.astype('f')
    return cv2.remap(m, X, Y, cv2.INTER_LINEAR)
sat = mosaic('s2', 11)[..., ::-1].astype('f') / 255; dem = mosaic('dem', 10); print(sat.shape, dem.min(), dem.max())
k = W / ((E_ - W_) * 94.18)                                     # px per km
P = lambda lon, lat: np.stack([(np.asarray(lon) - W_) / (E_ - W_) * W, (N_ - np.asarray(lat)) / (N_ - S_) * H], -1)
R = eval('{' + re.search(r'^R = \{.*?\n(.*?)\n\}', open(D + '/regions.py').read(), re.S | re.M).group(1) + '}')
riv = [np.array([(x / 94.18 + 35.35, y / 111.17 + 32.25) for x, y in r]) for r in json.load(open(D + '/features.json'))['rivers']]
def along(a, b):
    c = [(np.hypot(*(r - a).T).min() + np.hypot(*(r - b).T).min(), i) for i, r in enumerate(riv)]; r = riv[min(c)[1]]; i, j = (int(np.hypot(*(r - q).T).argmin()) for q in (a, b))
    return [tuple(p) for p in (r[i:j + 1] if i <= j else r[j:i + 1][::-1])]
idx = np.zeros((H, W), 'uint8'); cols = np.zeros((11, 3), 'f')
for n, (name, col, pts) in R.items():
    q = []
    for i, p in enumerate(pts): q += along(pts[i - 1], pts[(i + 1) % len(pts)]) if isinstance(p, str) else [p]
    cv2.fillPoly(idx, [np.round(P(*np.array(q).T) * 16).astype('int32')], n, shift=4); cols[n] = [int(col[i:i + 2], 16) / 255 for i in (1, 3, 5)]
rng = np.random.default_rng(4); gx, gy = np.meshgrid(np.arange(W, dtype='f'), np.arange(H, dtype='f'))   # wander, so frontiers are not ruler lines
ds = [sum(cv2.resize(rng.standard_normal((H // s, W // s)).astype('f'), (W, H), interpolation=cv2.INTER_CUBIC) * w for s, w in ((230, 13), (95, 6), (38, 2.4))) for _ in (0, 1)]
idx = cv2.remap(idx, gx + ds[0], gy + ds[1], cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
# water: the sea (at or below 0 west of the coast) and the two dead-flat lakes
cc = lambda m: cv2.connectedComponents(m.astype('uint8'), connectivity=4)[1]
l_ = cc(dem <= .5); wet = l_ == l_[H // 2, 5]
flat = cv2.blur(np.abs(cv2.Laplacian(cv2.GaussianBlur(dem, (0, 0), 1.5), cv2.CV_32F)), (7, 7)) < .05
for lon, lat in ((35.59, 32.82), (35.48, 31.60)):               # Galilee, Dead Sea
    x, y = P(lon, lat).astype(int); l_ = cc(np.abs(cv2.GaussianBlur(dem, (0, 0), 3) - dem[y, x]) < (9 if lat < 32 else 2.5)); wet |= cv2.dilate((l_ == l_[y, x]).astype('uint8'), np.ones((9, 9))) > 0
wet = cv2.morphologyEx(cv2.morphologyEx(wet.astype('uint8'), cv2.MORPH_CLOSE, np.ones((21, 21))), cv2.MORPH_OPEN, np.ones((13, 13)))
soft = cv2.GaussianBlur(wet.astype('f'), (0, 0), 2)[..., None]
lum = sat @ np.array([.3, .59, .11], 'f'); a = lum[..., None] + (sat - lum[..., None]) * 1.35
a = np.clip(a, 0, 1) ** 1.25; hp = lum - cv2.GaussianBlur(lum, (0, 0), 40); 
dy, dx = np.gradient(cv2.GaussianBlur(dem, (0, 0), 1.2)); sh = np.clip(1 + (dx * .8 - dy * .6) * -.045, .45, 1.6)[..., None]
c = cols[idx]; c = cv2.GaussianBlur(c, (0, 0), 3)
warm = np.array([1.0, .74, .42], 'f'); l3 = (lum / (1 + 1.1 * lum) * 1.5)[..., None]                    # hold the bright desert
base = (a / (1 + .9 * a) * .55 + l3 * warm * .42 + l3 * c * .34) * sh * (1 + hp[..., None] * 1.7); base = base / (1 + .28 * base)
sea = np.array([.035, .20, .36], 'f') * (1 + (cv2.GaussianBlur(rng.standard_normal((H, W)).astype('f'), (0, 0), 1.6) * 1.1)[..., None])
o = base * (1 - soft) + sea * soft
sd = cv2.distanceTransform(wet, cv2.DIST_L2, 5) / k; o += (np.exp(-sd / 2.4) * wet)[..., None] * np.array([.05, .42, .50], 'f') * .8
edge = np.zeros((H, W), 'uint8'); edge[:, 1:] |= idx[:, 1:] != idx[:, :-1]; edge[1:] |= idx[1:] != idx[:-1]; edge[wet > 0] = 0
d = cv2.distanceTransform(1 - edge, cv2.DIST_L2, 5) / k; land = 1 - soft
o += np.exp(-d / 1.5)[..., None] * c * .55 * land; o = o * (1 - np.exp(-(d / .32)**2)[..., None] * land) + (c * .35 + .72) * np.exp(-(d / .32)**2)[..., None] * land
cv2.imwrite(D + '/tex.jpg', (np.clip(o, 0, 1) * 255).astype('uint8')[..., ::-1], [1, 94])
dem = np.maximum(dem, -440); dem[(wet > 0) & (gx < P(35.2, 32)[0])] = 0; q = np.clip(cv2.resize(cv2.GaussianBlur(dem, (0, 0), 3), (1024, H // 4), interpolation=cv2.INTER_AREA) + 500, 0, 65535).astype('uint16')
cv2.imwrite(D + '/dem.png', np.dstack([np.zeros_like(q), q >> 8, q & 255]).astype('uint8')); print('ok', W, H)
