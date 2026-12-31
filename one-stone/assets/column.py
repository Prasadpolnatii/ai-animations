"""Column 33 of the Great Isaiah Scroll (Isaiah 40:2-28), written again in the letters of that scroll: the first hand, and the second hand that put in the missing line.

    python3 assets/column.py FONTS TEXT.json      # -> assets/letters/column.png (red: first hand, green: second hand, blue: order in which the second hand writes; red and green are
                                                  #    distances to the edge of the ink, 128 = on the edge), assets/letters/pen.bin (ways of the pen), column.json

FONTS: the "Ancient Semitic Fonts" of the Culmus project (Yoram Gnat, GPL 2 with font exception): Hebrew-Square-Isaiah.ttf has the letters of this very scroll, Hebrew-Square-Habakkuk.ttf those of a later
hand. TEXT: the 31 verses of the chapter (Westminster Leningrad Codex, public domain); a few words are spelled as in the scroll. Line 7: the first hand goes straight from "flower" to "but the word";
another hand wrote the rest of verses 7 and 8 over the line and down the left margin, with four dots in place of the Name (http://www.ao.net/~fmoeller/qum-33.htm).
"""
import json, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter1d

FONTS = pathlib.Path(sys.argv[1]); V = json.load(open(sys.argv[2])); OUT = pathlib.Path(__file__).resolve().parent / "letters"; OUT.mkdir(exist_ok=True)
K = 24                                                       # points in a millimetre
W, H = 176, 262                                              # millimetres
RIGHT, WIDE, TOP, PITCH = 160.0, 139.0, 13.0, 7.75           # the right edge of the column, its width, the first ruled line, from line to line
rng = np.random.default_rng(40)
one, two = ImageFont.truetype(str(FONTS / "Hebrew-Square-Isaiah.ttf"), 5.3 * K), ImageFont.truetype(str(FONTS / "Hebrew-Square-Habakkuk.ttf"), 3.25 * K)
SPELL = {"כל": "כול", "וכל": "וכול", "אלהינו": "אלוהינו", "אלהיכם": "אלוהיכמה", "לאלהינו": "לאלוהינו", "כי": "כיא", "חסדו": "חסדיו", "ירושלם": "ירושלים", "אמר": "אומר", "ואמר": "ואומרה", "גיא": "גי", "לכל": "לכול", "כלם": "כולם"}


def glyph(font, c, jitter=1.0):
    """One letter as a mask, its left edge and its height over the line, a little different every time."""
    im = Image.new("L", (int(9 * K), int(11 * K)), 0); d = ImageDraw.Draw(im); d.text((2.5 * K, 7.5 * K), c, font=font, fill=255, anchor="ls")
    a, s = rng.normal(0, 1.5) * jitter, 1 + rng.normal(0, .030) * jitter; im = im.rotate(a, Image.BICUBIC, center=(4 * K, 6 * K)); im = im.resize((int(im.width * s), int(im.height * (1 + rng.normal(0, .03) * jitter))), Image.BICUBIC); m = np.asarray(im) > 110
    ys, xs = np.nonzero(m); return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1], (7.5 * K * im.height / (11 * K) - ys.min()) / K


def stamp(ink, m, x, y):
    j, i = round(y * K), round(x * K); a, b = max(0, j), max(0, i); q = m[a - j:, b - i:][: ink.shape[0] - a, : ink.shape[1] - b]; ink[a:a + q.shape[0], b:b + q.shape[1]] |= q


def write(ink, font, words, x, y, gap, space, way=None, order=None, start=0.0, keep=None):
    """From right to left; x: where the first letter begins (its right edge), y: the foot of the letters. Returns where the line ends, and keeps the way of the pen."""
    n = 0
    for w in words:
        for c in w:
            m, up = glyph(font, c); wd = m.shape[1] / K; yy = y - up + .16 * np.sin(x / 9.0) + rng.normal(0, .05); stamp(ink, m, x - wd, yy)
            if keep is not None: keep.append((m, x - wd, yy))
            if way is not None:
                h, l = m.shape; xs = np.arange(l - 1, -1, -max(1, l // 14)); prev = None
                for i in xs:
                    col = np.nonzero(m[:, max(0, i - 1):i + 2].any(1))[0]
                    if len(col): top, low = col.min(), col.max(); mid = low if (len(way) // 3) % 2 else top; way.append((x - wd + i / K, yy + (top * .35 + low * .65 if len(way) % 2 else top * .7 + low * .3) / K, 0.0))
                way.append((x - wd - gap * .5, yy + h / K * .4, 1.0))
            if order is not None:
                j, i = round(yy * K), round((x - wd) * K); order[j:j + m.shape[0], i:i + m.shape[1]][m] = start + n; n += 1
            x -= wd + gap * (1 + rng.normal(0, .25))
        x -= space
        if way is not None: way.append((x + space * .4, y - 1.5, 2.0))
    return x, n


# ---- the lines of the first hand ----
T = [w for k in range(1, 28) for w in [SPELL.get(q, q) for q in V[k].split() if q not in ("ס", "פ")]]
stop = next(i for i, w in enumerate(T) if w == "השדה"); before, rest = T[:stop], T[stop:]
head = ["השדה", "יבש", "חציר", "נבל", "ציץ", "ודבר", "אלוהינו", "יקום", "לעולם"]; after = rest[rest.index("לעולם") + 1:]
n = 31 - 7; q = 0
probe = ImageDraw.Draw(Image.new("L", (8, 8))); wide = lambda L: sum(probe.textlength(w, font=one) / K + .22 * len(w) for w in L) + 2.35 * (len(L) - 1)
lines = []; L = []
for w in before[::-1]:                                   # the six lines before it are filled from below
    if wide([w] + L) > WIDE: lines.insert(0, L); L = []
    if len(lines) == 6: break
    L.insert(0, w)
lines.append(head)
while len(lines) < 31 and q < len(after):
    L = []
    while q < len(after) and wide(L + [after[q]]) < WIDE * 1.0: L.append(after[q]); q += 1
    lines.append(L)
ink = np.zeros((H * K, W * K), bool); way1 = []; spots = {}; stood = []        # stood: the letters of "but the word of our God stands forever"
for i, L in enumerate(lines):
    y = TOP + PITCH * (i + 1) - (.9 if i < 6 else 0); s = 2.35 if wide(L) > WIDE * .82 else 2.35; f = min(1.0, WIDE / wide(L)); way = way1 if i == 6 else None
    if i == 6:        # the line in question: where does the gap in the text lie?
        x = RIGHT
        for j, w in enumerate(L): spots[j] = x; x, _ = write(ink, one, [w], x, y, .22 * f, s * f, way, keep=stood if j > 4 else None)
        spots[len(L)] = x
    else: write(ink, one, L, RIGHT + rng.normal(0, .35), y, .22 * f, s * f)
    print(i + 1, len(L), round(wide(L), 1), " ".join(L[:3]), "...")
# ---- the second hand ----
second = np.zeros_like(ink); order = np.zeros(ink.shape, np.int32); y7 = TOP + PITCH * 7; way2 = []; a = 1
x, n = write(second, two, ["כיא", "רוח"], spots[5] + 1.2, y7 - 4.75, .16, 1.7, way2, order, a); a += n; dots = []
for i in range(4): dots.append((x - .55 - 1.62 * i, y7 - 5.75 + rng.normal(0, .06)))
x = dots[-1][0] - 2.0; x, n = write(second, two, ["נשבה", "בוא"], x, y7 - 4.75, .16, 1.7, way2, order, a + 4); a += n + 4; x, n = write(second, two, ["הכן", "חציר", "העם"], spots[9] - .2, y7 - .3, .16, 1.6, way2, order, a); a += n
# down the left margin, turned by a quarter
m2, o2 = np.zeros((14 * K, 120 * K), bool), np.zeros((14 * K, 120 * K), np.int32); way3 = []; xe, n = write(m2, two, ["יבש", "חציר", "נבל", "ציץ", "ודבר", "אלוהינו"], 118, 9, .16, 1.8, way3, o2, a); a += n
r, ro = np.rot90(m2, 1), np.rot90(o2, 1); X0, Y0 = 8.2, y7 + 2.0; j, i = round(Y0 * K), round((X0 - 7.5) * K); h, w = min(r.shape[0], second.shape[0] - j), min(r.shape[1], second.shape[1] - i); h = min(h, r.shape[0] - 2 * K); second[j:j + h, i:i + w] |= r[2 * K:2 * K + h, :w]; order[j:j + h, i:i + w] = np.maximum(order[j:j + h, i:i + w], ro[2 * K:2 * K + h, :w]); way2 += [(X0 - 7.5 + y, Y0 + (118 - x), l) for x, y, l in way3]
full = max(1, order.max()); ord_ = np.zeros(order.shape, np.uint8); d, (jj, ii) = edt(order == 0, return_indices=True); near = d < K * 1.2; ord_[near] = np.clip(order[jj[near], ii[near]] * 254.0 / full + 1, 1, 255).astype(np.uint8)
sdf = lambda b: np.clip(128 + (edt(b) - edt(~b)) * (127 / (.55 * K)), 0, 255).astype(np.uint8)       # full scale: 0.55 mm
Image.fromarray(np.stack([sdf(ink), sdf(second), ord_], 2)).save(OUT / "column.png", optimize=True)
def even(w):        # the pen moves at an even pace; third value: how high it is lifted
    p = np.array(w, "f"); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T) + .02)]; t = np.linspace(0, s[-1], 1200); return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1]), np.interp(t, s, (p[:, 2] > 0).astype("f"))], 1)
with open(OUT / "pen.bin", "wb") as f:
    for w in (way1, way2): p = even(w); f.write(struct.pack("<I", len(p))); f.write(p.astype("<f4").tobytes())
json.dump({"w": W, "h": H, "line7": y7, "pitch": PITCH, "top": TOP, "right": RIGHT, "spots": [round(float(spots[i]), 2) for i in range(10)], "dots": [[round(float(a), 2), round(float(b), 2)] for a, b in dots], "margin": [X0, Y0], "count": int(full)}, open(OUT / "column.json", "w")); print(json.load(open(OUT / "column.json")))
Image.fromarray(np.where(ink[..., None], (26, 18, 12), np.where(second[..., None], (40, 24, 90), (214, 186, 140))).astype(np.uint8)).resize((W * 6, H * 6), Image.LANCZOS).save(sys.argv[3] if len(sys.argv) > 3 else "/tmp/column-look.png")
import solids
solids.save(OUT / "stand-scroll.bin", [(x + m.shape[1] / K / 2, TOP + PITCH * 7, *solids.body(m, K, -m.shape[1] / K / 2, TOP + PITCH * 7 - y, 1.15, .13)) for m, x, y in stood])
