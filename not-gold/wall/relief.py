"""The wall of Shoshenq at Karnak, from the drawing of 1849-59, turned into depth.

    python3 wall/relief.py PLATE252.jpg PLATE253.jpg      # -> assets/wall/{god,men,col1,col2}.png (16-bit heights), rings.json; previews in cache/

R. Lepsius, Denkmaeler aus Aegypten und Aethiopien, Abth. III, Bl. 252 and 253 a (drawn by E. Weidenbach; public domain), scan: ULB Halle.
Egyptian sunk relief: the outline is cut deep, inside it the figure swells back up to the level of the wall.
"""
import json, pathlib, sys, time
import cv2, numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import cg

ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "assets" / "wall"; OUT.mkdir(parents=True, exist_ok=True); CACHE = ROOT / "cache"; CACHE.mkdir(exist_ok=True)
FOOT = .3139                                            # one Rhenish foot in metres; the scale bar of both plates is 80 points long
UP = 4                                                  # points per point of the scan
MM = 1000 * FOOT / 80 / UP                              # millimetres per point after that
disc = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def lines(img):
    """0..1: how dark the drawing is, the paper taken out, four times as fine, edges smooth."""
    g = img[..., 1].astype(np.float32); paper = cv2.GaussianBlur(cv2.dilate(cv2.medianBlur(img[..., 1], 5), np.ones((25, 25))), (0, 0), 25).astype(np.float32); d = np.clip(1 - g / np.maximum(paper, 1), 0, 1)
    b = cv2.resize(d, None, fx=UP, fy=UP, interpolation=cv2.INTER_CUBIC); return cv2.GaussianBlur(b, (0, 0), 1.6)


def rings(L, to):
    """The 156 name rings: rows of 13, then of 17, then 23, counted from the right as scholars do. Each is looked for near its place in the row."""
    q = cv2.GaussianBlur(cv2.resize(L.astype(np.float32), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), 1.0); w, h = 31, 66; t = np.zeros((h + 10, w + 10), np.float32); r = w // 2
    cv2.line(t, (5 + r, 5 + r), (5 + r, 5 + h - r), 1, w); t = cv2.GaussianBlur(t - cv2.erode(t, disc(5)), (0, 0), 1.0); s = cv2.matchTemplate(q, t, cv2.TM_CCOEFF_NORMED); R = []
    for y, x0, x1, n in [(y, 158, 515, 13) for y in (584, 659, 733, 809, 883)] + [(y, 158, 648, 17) for y in (959, 1035, 1111, 1187)] + [(1264, 158, 823, 23)]:
        for i in range(n):
            cx, cy = to([(x1 + (x0 - x1) * i / (n - 1), y)])[0]; a, b = int(cx / 4 - (w + 10) / 2), int(cy / 4 - (h + 10) / 2); y0, x0_ = max(0, b - 9), max(0, a - 9); win = s[y0 : b + 10, x0_ : a + 10]
            if win.size and win.max() > .16: j, k = np.unravel_index(win.argmax(), win.shape); cx, cy = (x0_ + k + (w + 10) / 2) * 4, (y0 + j + (h + 10) / 2) * 4
            R.append((float(cx), float(cy), float(win.max()) if win.size else 0.0))
    return R


def swell(L, solid, reach):
    """A skin stretched over the figure: held down at the lines, free between them (screened Laplace, no creases). -1 at a line .. 0 far away."""
    f = .25; l = cv2.resize(L.astype(np.float32), None, fx=f, fy=f, interpolation=cv2.INTER_AREA) > .30; s = cv2.resize(solid.astype(np.float32), None, fx=f, fy=f, interpolation=cv2.INTER_AREA) > .5; r = cv2.resize(reach, None, fx=f, fy=f, interpolation=cv2.INTER_AREA) * f / MM
    free = s & ~l; idx = -np.ones(l.shape, np.int64); n = int(free.sum()); idx[free] = np.arange(n); rows, cols, b = [], [], np.zeros(n); deg = np.zeros(n)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        o = np.roll(idx, (-dy, -dx), (0, 1)); ol = np.roll(l, (-dy, -dx), (0, 1)); a = idx[free]; deg += 1; k = o[free]; ok = k >= 0; rows.append(a[ok]); cols.append(k[ok]); b += np.where(ol[free], -1.0, 0)        # an open edge of the figure lies level with the wall
    rr = 1 / np.maximum(r[free], .5) ** 2; A = diags(deg + rr) - coo_matrix((np.ones(sum(map(len, rows))), (np.concatenate(rows), np.concatenate(cols))), (n, n)).tocsr(); M = diags(1 / (deg + rr)); x, info = cg(A.tocsr(), b, rtol=3e-4, maxiter=400, M=M); h = np.zeros(l.shape, np.float32); h[free] = x; h[l] = -1; return np.clip(cv2.resize(h, (L.shape[1], L.shape[0]), interpolation=cv2.INTER_CUBIC), -1, 0)


def carve(d, name, big=(), men=None):
    """big: (rough outline, depth mm, reach mm) of the giants; men: look for the rows of bound men."""
    t0 = time.time(); top = cv2.dilate(d, disc(13)); L = d > np.maximum(.095, .46 * top); lab, n = nd.label(L, np.ones((3, 3))); area = np.bincount(lab.ravel(), minlength=n + 1); peak = nd.maximum(d, lab, np.arange(n + 1)); ok = (area > 90) & (peak > .14); ok[0] = False; L = ok[lab]
    faint = (d > .055) & (cv2.dilate(d, disc(9)) < .235); worn = cv2.GaussianBlur(faint.astype(np.float32), (0, 0), 11); worn = np.clip((worn - .30) / .20, 0, 1); L &= ~((worn > .5) & (top < .26))       # hatching: the draughtsman's sign for broken stone
    R = rings(L, men) if men else []; H, W = d.shape; form = np.zeros((H, W), np.uint8)
    for x, y, _ in R:
        P = lambda q: [np.int32([(x + a, y + b) for a, b in q])]; cv2.ellipse(form, (int(x - 14), int(y - 266)), (62, 54), 0, 0, 360, 1, -1); cv2.fillPoly(form, P([(-104, -212), (-62, -226), (44, -226), (54, -190), (40, -130), (-50, -130), (-72, -90), (-70, 14), (-110, 14), (-108, -130)]), 1); cv2.line(form, (int(x), int(y - 75)), (int(x), int(y + 75)), 1, 126)
    for p, _, _ in big: cv2.fillPoly(form, [np.int32(p)], 1)
    def closed(gap, least):                                # figures: everything a line runs round, small gaps in it bridged
        shut = cv2.morphologyEx(L.astype(np.uint8), cv2.MORPH_CLOSE, disc(gap)) > 0; free, m = nd.label(~shut); size = np.bincount(free.ravel(), minlength=m + 1); part = nd.sum(form, free, np.arange(m + 1)) / np.maximum(size, 1); fig = (part > least) | (size < 9000); fig[0] = False; return cv2.dilate(fig[free].astype(np.uint8), disc(gap)) > 0
    solid = closed(7, .72) | closed(15, .74) | closed(27, .76); solid = cv2.morphologyEx((solid | L).astype(np.uint8), cv2.MORPH_CLOSE, disc(9)) > 0
    dist = cv2.distanceTransform((~L).astype(np.uint8), cv2.DIST_L2, 5) * MM; depth = np.full(d.shape, 8.5, np.float32); reach = np.full(d.shape, 9.0, np.float32); body = cv2.GaussianBlur(form.astype(np.float32), (0, 0), 6); reach += 9 * body
    for p, dm, wm in big: k = np.zeros(d.shape, np.uint8); cv2.fillPoly(k, [np.int32(p)], 1); s = cv2.GaussianBlur(cv2.dilate(k, disc(31)).astype(np.float32), (0, 0), 7); depth += (dm - 8.5) * s; reach += (wm - 18) * s
    bend = swell(L, solid, reach); edge = -depth * np.exp(-(dist / 2.0) ** 2); h = np.where(solid, np.minimum(depth * bend * .80, edge * .92), edge); noise = lambda s, k: cv2.resize(np.random.default_rng(k).standard_normal((int(H / s) + 2, int(W / s) + 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); rough = noise(70, 1) + .6 * noise(26, 2) + .35 * noise(9, 3); h += -np.clip(1.5 + 1.7 * rough, 0, 9) * cv2.GaussianBlur(worn, (0, 0), 5)
    h = cv2.GaussianBlur(h.astype(np.float32), (0, 0), 1.2); half = cv2.resize(h, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); cv2.imwrite(str(OUT / f"{name}.png"), np.clip((half + 40) / 50 * 65535, 0, 65535).astype(np.uint16), [cv2.IMWRITE_PNG_COMPRESSION, 9])        # 16 bits: -40 .. +10 mm, 1.96 mm a point
    gy, gx = np.gradient(h / MM); nz = 1 / np.sqrt(gx * gx + gy * gy + 1); cv2.imwrite(str(CACHE / f"{name}.png"), (255 * np.clip((-gx * -.62 + -gy * -.62 + .48) * nz, 0, 1)).astype(np.uint8)); print(name, d.shape, f"{W * MM / 1000:.2f} x {H * MM / 1000:.2f} m", len(R), "rings", f"{time.time() - t0:.0f} s"); return R


if __name__ == "__main__":
    a = cv2.rotate(cv2.imread(sys.argv[1]), cv2.ROTATE_90_COUNTERCLOCKWISE)[76:2085, 220:1343]; b = cv2.imread(sys.argv[2])[164:2040, 98:1000]
    T = lambda pts: [((x / .62 - 220) * UP, (y / .62 - 76) * UP) for x, y in pts]
    amun = T([(517, 112), (533, 104), (552, 100), (570, 97), (585, 112), (657, 316), (657, 345), (664, 380), (655, 398), (658, 412), (690, 415), (735, 425), (738, 372), (742, 310), (755, 283), (772, 277), (770, 310), (752, 385), (768, 395), (768, 440), (756, 450), (705, 462), (706, 520), (740, 575), (775, 588), (780, 612), (745, 606), (690, 548), (680, 512), (660, 545), (675, 718), (650, 720), (690, 840), (705, 868), (778, 893), (775, 903), (690, 905), (650, 800), (585, 750), (582, 880), (650, 897), (645, 905), (532, 893), (548, 720), (568, 560), (572, 470), (530, 455), (530, 425), (560, 412), (600, 400), (570, 330)])
    goddess = T([(680, 985), (715, 978), (727, 1010), (757, 1070), (765, 1090), (745, 1100), (715, 1050), (716, 1100), (717, 1195), (738, 1204), (690, 1205), (680, 1100), (672, 1050), (682, 1015)])
    R = carve(lines(a), "god", [(amun, 24, 95), (goddess, 14, 45)], T); (OUT / "rings.json").write_text(json.dumps([[round(x * MM / 1000, 4), round(y * MM / 1000, 4), round(s, 2)] for x, y, s in R]))        # metres from the upper left corner
    big = [np.float32([(200, 740), (480, 740), (900, 700), (930, 1620), (100, 1640), (0, 1100), (0, 760)]) * UP]; carve(lines(b), "men", [(p, 13, 34) for p in big])
    c = cv2.imread(sys.argv[2])                              # the two scenes from the same court (253 b and c): the king before the gods; for the columns
    for name, (x0, y0, x1, y1) in dict(col1=(1034, 440, 1500, 1128), col2=(1034, 1212, 1500, 1885)).items(): carve(lines(c[y0:y1, x0:x1]), name, [(np.float32([(30, 300), (466, 300), (466, 688), (30, 688)]) * UP, 11, 30)])
