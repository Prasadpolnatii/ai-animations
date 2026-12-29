"""Everything in the film that has writing on it.    python3 assets/lettering.py assets/fonts assets/geo assets/letters [rose chart marble scroll]

rose.png    the stone compass in the pavement of Thugga (Dougga, Tunisia; CIL VIII 26652): two rings, twelve winds. How deep each spot is cut.
chart.jpg   a sea chart in the manner of 1848, drawn from the real coasts and mountains (our drawing, no copy of an old one)
marble.png  IG XIV 601, Malta, AD 14-37: "L. Castricius Prudens of the tribe Quirina, Roman knight, first of the Maltese, and patron ..." How deep each spot is cut
scroll.png  Acts 27:36 and the end of 27:35 in capitals without spaces, as books were written then. How much ink
"""
import math, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

F, GEO, OUT = map(pathlib.Path, sys.argv[1:4]); WANT = sys.argv[4:] or ["rose", "chart", "marble", "scroll"]; OUT.mkdir(parents=True, exist_ok=True); Image.MAX_IMAGE_PIXELS = None
def cinzel(size, w=600):
    f = ImageFont.truetype(str(F / "Cinzel.ttf"), size); f.set_variation_by_axes([w]); return f
def greek(size, part="greek"):
    from fontTools.ttLib import TTFont
    p = pathlib.Path(f"/tmp/neohellenic-{part}.ttf")
    if not p.exists(): t = TTFont(next(F.glob(f"gfs-neohellenic-{part}*"))); t.flavor = None; t.save(p)
    return ImageFont.truetype(str(p), size)
def cut(mask, width):                                                       # a chisel leaves a groove with sloping sides
    return np.clip(distance_transform_edt(mask) / width, 0, 1)


def rose(n=4096, span=9.0):
    px = n / span; big = Image.new("L", (n, n), 0); d = ImageDraw.Draw(big); c = n / 2
    ring = lambda r, w: d.ellipse([c - r * px, c - r * px, c + r * px, c + r * px], outline=255, width=max(1, round(w * px)))
    ring(4.05, .045); ring(3.95, .018); ring(3.06, .035); ring(1.05, .030)
    for k in range(24):
        a = math.radians(k * 15); r0, r1 = (1.05, 3.06); w = round((.030 if k % 2 == 0 else .014) * px); d.line([c + math.sin(a) * r0 * px, c - math.cos(a) * r0 * px, c + math.sin(a) * r1 * px, c - math.cos(a) * r1 * px], fill=255, width=w)
        if k % 2: d.line([c + math.sin(a) * 3.06 * px, c - math.cos(a) * 3.06 * px, c + math.sin(a) * 3.95 * px, c - math.cos(a) * 3.95 * px], fill=255, width=round(.018 * px))
    names = ["SEPTENTRIO", "AQVILO", "EVROAQVILO", "VOLTVRNVS", "EVRVS", "LEVCONOTVS", "AVSTER", "LIBONOTVS", "AFRICVS", "FAVONIVS", "ARGESTES", "CIRCIVS"]; size = round(.42 * px)          # letters stand on the inner ring and look outward, all equally high
    while cinzel(size, 700).getlength("LEVCONOTVS") * 1.05 / px > 3.40 * math.radians(27.2): size -= 2
    f = cinzel(size, 700)
    for k, name in enumerate(names):
        w = [f.getlength(ch) + (.04 if len(name) < 9 else .008) * px for ch in name]; total = sum(w) * 1.04 / px
        at = -total / 2
        for ch, q in zip(name, w):
            q = q * 1.04 / px; a = math.radians(k * 30) + (at + q / 2) / 3.40; at += q; g = Image.new("L", (size * 2, size * 2), 0); b = f.getbbox(ch); ImageDraw.Draw(g).text((size - (b[0] + b[2]) / 2, size - (b[1] + b[3]) / 2 if ch != "Q" else size - f.getbbox("E")[1] / 2 - f.getbbox("E")[3] / 2), ch, font=f, fill=255); g = g.rotate(-math.degrees(a), resample=Image.BICUBIC); x, y = c + math.sin(a) * 3.50 * px, c - math.cos(a) * 3.50 * px; big.paste(255, (round(x) - size, round(y) - size), g)
    m = gaussian_filter(np.asarray(big).astype("f"), 1.0) > 110; a = gaussian_filter(cut(m, 6.5), .8); Image.fromarray((a * 255).astype(np.uint8)).save(OUT / "rose.png", optimize=True); print("rose", a.shape)


def heights(name):
    import cv2
    return cv2.imread(str(GEO / f"{name}-hgt.png"), cv2.IMREAD_UNCHANGED).astype(np.float32) / 4 - 6100


BOX = (10.0, 28.0, 30.4, 41.2)                                               # what the chart shows: west, east, south, north
def chart(w=4500):
    e = heights("region"); W, E, S_, N = 8, 30, 29, 42; ph = e.shape[1] / (E - W); w0, e0, s0, n0 = BOX; crop = e[int((N - n0) * ph):int((N - s0) * ph), int((w0 - W) * ph):int((e0 - W) * ph)]; stretch = 1 / math.cos(math.radians(35.8)); h = round(w * (n0 - s0) / (e0 - w0) * stretch)
    e = zoom(crop, (h / crop.shape[0], w / crop.shape[1]), order=1); e = gaussian_filter(e, 2.2); land = e > 2.0; rng = np.random.default_rng(4); ink = np.zeros((h, w), np.float32); out = distance_transform_edt(~land); ins = distance_transform_edt(land)
    ink = np.maximum(ink, np.clip(1.7 - np.abs(out - ins), 0, 1))
    for r, v in ((8, .75), (17, .60), (28, .46), (41, .34), (56, .24), (73, .15)): ink = np.maximum(ink, v * np.clip(1.15 - np.abs(out - r - 1.2 * gaussian_filter(rng.standard_normal((h, w)), 9) * 9), 0, 1))
    im = Image.fromarray((ink * 255).astype(np.uint8)); d = ImageDraw.Draw(im); X = lambda lo: (lo - w0) / (e0 - w0) * w; Y = lambda la: (n0 - la) / (n0 - s0) * h
    gy, gx = np.gradient(gaussian_filter(e, 2.5)); s = np.hypot(gx, gy)
    for _ in range(230000):                                                  # hachures: strokes that run down the slopes, the steeper the thicker
        y, x = int(rng.integers(4, h - 4)), int(rng.integers(4, w - 4)); q = s[y, x]
        if not land[y, x] or q < 1.6 or rng.random() > min(1, q / 16): continue
        L = 5 + 9 * min(1, q / 26) ; ux, uy = gx[y, x] / q, gy[y, x] / q; d.line([x - ux * L / 2, y - uy * L / 2, x + ux * L / 2, y + uy * L / 2], fill=int(95 + 150 * min(1, q / 26)), width=1 if q < 13 else 2)
    sea = lambda lo, la: not land[min(h - 1, max(0, int(Y(la)))), min(w - 1, max(0, int(X(lo))))]
    for lo in range(int(w0) + 1, int(e0) + 1): d.line([X(lo), 0, X(lo), h], fill=46, width=1)
    for la in range(int(s0) + 1, int(n0) + 1): d.line([0, Y(la), w, Y(la)], fill=46, width=1)
    cx, cy = X(18.6), Y(33.0)                                                # a wind rose with its rays
    ray = Image.new("L", (w, h), 0); r = ImageDraw.Draw(ray)
    for k in range(32): a = math.radians(k * 11.25); r.line([cx, cy, cx + math.sin(a) * 6000, cy - math.cos(a) * 6000], fill=52 if k % 4 else 74, width=1)
    ray = np.where(land, 0, np.asarray(ray)); im = Image.fromarray(np.maximum(np.asarray(im), ray)); d = ImageDraw.Draw(im)
    for k in range(16):
        a, R = math.radians(k * 22.5), 210 if k % 4 == 0 else 150 if k % 2 == 0 else 105; tip = (cx + math.sin(a) * R, cy - math.cos(a) * R)
        for sgn in (-1, 1): b = a + sgn * math.radians(11); side = (cx + math.sin(b) * 44, cy - math.cos(b) * 44); d.polygon([(cx, cy), tip, side], fill=235 if sgn > 0 else 0, outline=235)
    rm = lambda s_: ImageFont.truetype(str(F / "IMFePIrm28P.ttf"), s_); it = lambda s_: ImageFont.truetype(str(F / "IMFePIit28P.ttf"), s_); sc = lambda s_: ImageFont.truetype(str(F / "IMFeGPsc28P.ttf"), s_)
    def text(lo, la, t, f, space=0, turn=0, ghost=True):
        q = [f.getlength(c) + space for c in t]; W_, H_ = int(sum(q)) + 60, int(f.size * 1.6); g = Image.new("L", (W_, H_), 0); D = ImageDraw.Draw(g); x = 30
        for c, a in zip(t, q): D.text((x, H_ * .16), c, font=f, fill=255); x += a
        g = g.rotate(turn, expand=True, resample=Image.BICUBIC); px, py = int(X(lo) - g.width / 2), int(Y(la) - g.height / 2)
        if ghost: halo = Image.fromarray((np.clip(gaussian_filter(np.asarray(g).astype("f"), 7) * 5, 0, 255)).astype(np.uint8)); im.paste(18, (px, py), halo)
        im.paste(245, (px, py), g)
    text(24.9, 35.72, "CRETE", sc(118), 34, -4); text(14.42, 35.55, "MALTA", sc(92), 12); text(24.05, 34.47, "Clauda", it(74), 4); text(14.1, 37.55, "SICILY", sc(118), 26, 4); text(16.2, 40.6, "ITALY", sc(128), 60, -38); text(21.9, 39.4, "GREECE", sc(128), 44, -52); text(13.2, 31.4, "AFRICA", sc(170), 150, -12); text(18.9, 36.35, "SEA  OF  ADRIA", it(150), 40, 3); text(18.75, 31.45, "The Great Syrtis", it(84), 8, 0); text(25.6, 38.0, "Aegean Sea", it(84), 8, -40)
    bx, by, bw, bh = int(X(23.05)), int(Y(32.95)), 1080, 470; d = ImageDraw.Draw(im); d.rectangle([bx, by, bx + bw, by + bh], fill=10, outline=235, width=5); d.rectangle([bx + 14, by + 14, bx + bw - 14, by + bh - 14], outline=200, width=2)
    for k, (t, f, y) in enumerate((("CHART", sc(110), 40), ("of the VOYAGE & SHIPWRECK", rm(62), 172), ("of Saint PAUL", rm(86), 250), ("1848", rm(76), 356))): d.text((bx + bw / 2 - f.getlength(t) / 2, by + y), t, font=f, fill=245)
    k = np.asarray(im).astype(np.float32) / 255; k = gaussian_filter(k, .55) * (1 - .22 * np.clip(gaussian_filter(rng.standard_normal((h, w)), 1.6) * 5, 0, 1)); tone = zoom(rng.random((h // 90 + 2, w // 90 + 2)), 90, order=3)[:h, :w] * .5 + zoom(rng.random((h // 22 + 2, w // 22 + 2)), 22, order=1)[:h, :w] * .2; paper = np.array([233, 216, 178], np.float32) * (1.02 - .16 * tone[..., None]) ; tint = np.array([206, 190, 148], np.float32) * (1.02 - .16 * tone[..., None]); base = np.where(land[..., None], paper * .35 + tint * .65, paper)
    foxed = np.zeros((h, w), np.float32)
    for _ in range(240): y, x, r_ = int(rng.integers(40, h - 40)), int(rng.integers(40, w - 40)), rng.integers(3, 16); yy, xx = np.ogrid[-40:40, -40:40]; foxed[y - 40:y + 40, x - 40:x + 40] += .22 * np.exp(-(yy ** 2 + xx ** 2) / (2.0 * r_ * r_))
    base = base * (1 - np.clip(foxed, 0, .4)[..., None] * np.array([.35, .55, .85])); a = base * (1 - k[..., None] * .93) + np.array([38, 28, 22]) * (k[..., None] * .93); Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(OUT / "chart.jpg", quality=90); print("chart", a.shape)


def marble(w=7168, h=1024, span=2.8):
    im = Image.new("L", (w, h), 0); d = ImageDraw.Draw(im); lines = ["Λ ΚΑΣΤΡΙΚΙΟΣ ΚΥΡ ΠΡΟΥΔΗΝΣ ΙΠΠΕΥΣ ΡΩΜ ΠΡΩΤΟΣ ΜΕΛΙΤΑΙΩΝ", "ΚΑΙ ΠΑΤΡΩΝ ΑΡΞΑΣ ΚΑΙ ΑΜΦΙΠΟΛΕΥΣΑΣ ΘΕΩ ΑΥΓΟΥΣΤΩ"]
    for k, t in enumerate(lines):
        size = 400
        while greek(size).getlength(t) > w * .955: size -= 4
        f = greek(size); d.text((w * .0225, h * (.10 + .44 * k)), t, font=f, fill=255)
        if k == 0: a = f.getlength(t[:t.index("ΠΡΩΤΟΣ")]); b = f.getlength(t); print("the title stands from", round((w * .0225 + a) / w, 4), "to", round((w * .0225 + b) / w, 4), "height", size / h)
    m = np.asarray(im) > 110; a = gaussian_filter(cut(m, 7), 1.0); Image.fromarray((a * 255).astype(np.uint8)).save(OUT / "marble.png", optimize=True); print("marble", a.shape)


def scroll(w=4096, h=2048):
    rng = np.random.default_rng(9); im = Image.new("L", (w, h), 0); f = greek(196); lat = greek(196, "latin"); text = "ΚΑΙΚΛΑCΑCΗΡΞΑΤΟΕCΘΙΕΙΝΕΥΘΥΜΟΙΔΕΓΕΝΟΜΕΝΟΙΠΑΝΤΕCΚΑΙΑΥΤΟΙΠΡΟCΕΛΑΒΟΝΤΟΤΡΟΦΗC"; n = 19; rows = [text[i:i + n] for i in range(0, len(text), n)]
    for j, row in enumerate(rows):
        x = 300.0
        for c in row: g = Image.new("L", (360, 360), 0); ImageDraw.Draw(g).text((80, 50), c, font=lat if c == "C" else f, fill=int(rng.integers(205, 256))); g = g.rotate(float(rng.normal(0, 1.2)), resample=Image.BICUBIC); im.paste(255, (int(x) - 80, int(60 + j * 330 + rng.normal(0, 4))), g); x += (lat if c == "C" else f).getlength(c) + 34
    a = np.asarray(im).astype(np.float32) / 255; a = gaussian_filter(a, 1.6); a = np.clip(a * 1.5 - .12, 0, 1) * (.80 + .20 * np.clip(gaussian_filter(rng.standard_normal((h, w)), 5) * 9 + .5, 0, 1)); Image.fromarray((a * 255).astype(np.uint8)).save(OUT / "scroll.png", optimize=True); print("scroll", len(rows), "rows")


for k in WANT: globals()[k]()
