"""The writing on the three finds, as relief maps for the engine: white stands high, black lies deep.

    python assets/relics.py FONT_DIR OUT_DIR

seal.png     the clay seal of the king: "Belonging to Hezekiah, (son of) Ahaz, king of Judah", a winged sun between two signs of life
siloam.png   the diggers' own words from the tunnel wall, in the real six lines (KAI 189)
prism.png    one side of an Assyrian clay prism. Most signs are only there to fill it; two lines carry the real phrase, marked in green:
             GIM MUSHEN qu-up-pi, "like a caged bird", and URU ur-sa-li-im-mu, "the city of Jerusalem"
letter.png   lines of ink on a papyrus sheet

The letters come from Noto Sans Phoenician and Noto Sans Cuneiform (OFL). Real hands of 700 BC differ a little from these fonts.
"""
import math, os, sys, tempfile, unicodedata
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter

SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); dice = np.random.default_rng(7); tmp = tempfile.mkdtemp()
def font(name, size):
    p = f"{tmp}/{name}.ttf"
    if not os.path.exists(p): f = TTFont(f"{SRC}/{name}.woff2"); f.flavor = None; f.save(p)
    return ImageFont.truetype(p, size)
OLD = dict(zip("אבגדהוזחטיכלמנסעפצקרשתךםןףץ", [chr(0x10900 + i) for i in range(22)] + [chr(0x10900 + i) for i in (10, 12, 13, 16, 17)]))
old = lambda s: [OLD.get(c, c) for c in s]
def write(d, text, right, y, f, gap, jitter=0.0, bend=0.0, bold=0):            # from right to left, letter by letter; gives back where each one stands
    x = right; at = []
    for c in old(text):
        at.append(x)
        if c == " ": x -= f.size * 0.30; continue
        w = d.textlength("·" if c == "." else c, font=f) if c != "." else f.size * 0.28; dy = dice.normal() * jitter * f.size; x -= w; dy += bend * ((x + w / 2 - d.im.size[0] / 2) / f.size) ** 2
        if c == ".": r = f.size * 0.05; d.ellipse([x + w / 2 - r, y - r, x + w / 2 + r, y + r], fill=255)
        else: d.text((x, y + dy), c, font=f, fill=255, anchor="lm", stroke_width=bold)
        x -= gap * f.size
    return at + [x]
def carve(im, soft, power=0.75):                                       # rounded edges: height grows from the outline inwards
    a = np.asarray(im).astype("f") / 255; e = distance_transform_edt(a > 0.5); return np.clip(e / soft, 0, 1) ** power

# ---- the king's seal: 16 mm across the picture ----
N = 1400; mm = N / 16; im = Image.new("L", (N, N)); d = ImageDraw.Draw(im); c = N / 2
f = font("noto-sans-phoenician", int(1.02 * mm))
for text, y, bend in (("לחזקיהו אחז", c - 2.10 * mm, .030 * mm / 1), ("מלך יהדה", c + 2.45 * mm, -.030 * mm)): at = write(ImageDraw.Draw(Image.new("L", (N, N))), text, N, 0, f, .12); write(d, text, c + (N - at[-1]) / 2, y, f, .12, 0, bend, int(.045 * mm))
d.ellipse([c - .78 * mm, c - .70 * mm, c + .78 * mm, c + .86 * mm], fill=255)
for s in (-1, 1):                                                      # wings, turned down at the tips, in rows of feathers
    for k in range(13):
        u = k / 12; x0 = c + s * (.85 + 1.75 * u) * mm; top = c + (-.42 + .62 * u * u) * mm; tip = top + (.62 + .55 * math.sin(math.pi * min(1, .25 + .75 * u))) * mm; d.line([x0, top, x0 + s * .20 * mm, tip], fill=255, width=int(.105 * mm))
    d.line([c + s * .75 * mm, c - .40 * mm, c + s * 1.7 * mm, c - .30 * mm, c + s * 2.75 * mm, c + .32 * mm], fill=255, width=int(.17 * mm), joint="curve")
    x = c + s * 3.55 * mm; d.ellipse([x - .30 * mm, c - .72 * mm, x + .30 * mm, c - .02 * mm], outline=255, width=int(.15 * mm)); d.line([x, c - .02 * mm, x, c + .95 * mm], fill=255, width=int(.16 * mm)); d.line([x - .42 * mm, c + .14 * mm, x + .42 * mm, c + .14 * mm], fill=255, width=int(.15 * mm))      # the sign of life
h = carve(im, .16 * mm); Y, X = np.mgrid[0:N, 0:N]; r = np.hypot((X - c) / 4.85, (Y - c) / 4.30) / mm; inside = np.clip((1.02 - r) / .10, 0, 1); rim = np.exp(-((r - 1.05) / .07) ** 2)
wear = gaussian_filter(dice.normal(size=(N, N)), 26); wear /= wear.std(); h = np.where(True, .30 + .34 * h * (1 - .22 * np.clip(wear, 0, 2)) * inside + (1 - inside) * .34 + .16 * rim, 0) + .012 * wear
v = np.clip(gaussian_filter(h, 2.2), 0, .999) * 255; whole = np.floor(v); Image.fromarray(np.dstack([whole, np.floor((v - whole) * 256), whole * 0]).astype(np.uint8)).save(f"{OUT}/seal.png")      # red: height; green: 256 finer steps between, so that no terraces show up close

# ---- the diggers' words ----
LINES = ["תמה . הנקבה . וזה . היה . דבר . הנקבה . בעוד . החצבם . מנפם . את", "הגרזן . אש . אל . רעו . ובעוד . שלש . אמת . להנקב . נשמע . קל . אש . ק", "רא . אל . רעו . כי . הית . זדה . בצר . מימן . ומשמאל . ובים . ה", "נקבה . הכו . החצבם . אש . לקרת . רעו . גרזן . על . גרזן . וילכו", "המים . מן . המוצא . אל . הברכה . במאתים . ואלף . אמה . ומא", "ת . אמה . היה . גבה . הצר . על . ראש . החצבם"]
WX, HX = 3300, 1050; im = Image.new("L", (WX, HX)); d = ImageDraw.Draw(im); f = font("noto-sans-phoenician", 84); at = []
for i, l in enumerate(LINES): at.append(write(d, l, WX - 90 - 6 * (i % 2), 120 + i * 162, f, 0.055, 0.035, 0, 3))
cut = carve(im, 7); wide = Image.new("L", (WX, HX)); a = np.zeros((HX, WX, 3), np.uint8); a[..., 0] = np.clip(255 * (1 - gaussian_filter(cut, 1.2)), 0, 255)
d2 = ImageDraw.Draw(wide)                                             # "a man's voice was heard, calling to his fellow": the end of line 2 and the start of line 3
for i, words in ((1, "קל . אש . ק"), (2, "רא . אל . רעו")): k = LINES[i].index(words); d2.rectangle([at[i][k + len(words)], 120 + i * 162 - 75, at[i][k], 120 + i * 162 + 75], fill=255)
print("line ends at", [round(q[-1]) for q in at], "of", WX)
a[..., 1] = (np.asarray(wide) > 0) * np.clip(255 * gaussian_filter(cut, 1.0), 0, 255); Image.fromarray(a).save(f"{OUT}/siloam.png")

# only the words about the voice, large: "the voice of a man calling / to his fellow"
im = Image.new("L", (1200, 720)); d = ImageDraw.Draw(im); f = font("noto-sans-phoenician", 215)
for i, l in enumerate(("קל אש קרא", "אל רעו")): q = write(ImageDraw.Draw(Image.new("L", (1200, 720))), l, 1200, 0, f, .10); write(d, l, 600 + (1200 - q[-1]) / 2, 200 + 310 * i, f, .10, 0, 0, 2)
a = np.zeros((720, 1200, 3), np.uint8); a[..., 0] = np.clip(255 * gaussian_filter(np.asarray(im).astype("f") / 255, 4.0), 0, 255); g = gaussian_filter(np.asarray(im).astype("f") / 255, 34); a[..., 1] = np.clip(255 * g / g.max(), 0, 255); Image.fromarray(a).save(f"{OUT}/voice.png")

# ---- the prism: 75 x 300 mm a side, 16 points a millimetre ----
PW, PH = 1200, 4800; ROW = 66; im = Image.new("L", (PW, PH)); mark = Image.new("L", (PW, PH)); d, d2 = ImageDraw.Draw(im), ImageDraw.Draw(mark); f = font("noto-sans-cuneiform", 47); cmap = TTFont(f"{SRC}/noto-sans-cuneiform.woff2").getBestCmap()
named = {n: unicodedata.lookup("CUNEIFORM SIGN " + n) for n in ("DIM2", "HU", "GUM", "UB", "PI", "URU", "UR", "SA", "LI", "IM", "MU")}
pool = [chr(k) for k in cmap if 0x12000 <= k < 0x12370 and " TIMES " not in unicodedata.name(chr(k), " TIMES ") and " OVER " not in unicodedata.name(chr(k)) and f.getlength(chr(k)) < 105 and f.getlength(chr(k)) > 14]; common = [pool[i] for i in dice.integers(0, len(pool), 90)]
REAL = {36: [named[n] for n in ("DIM2", "HU", "GUM", "UB", "PI")], 37: [named[n] for n in ("URU", "UR", "SA", "LI", "IM", "MU")]}
for r in range(PH // ROW):
    y = r * ROW + ROW / 2 + 4; d.line([0, r * ROW, PW, r * ROW], fill=120, width=3); x = 34 + dice.integers(0, 14); real = REAL.get(r)
    if real:
        row = [common[i] for i in dice.integers(0, 90, 4)] + real; first = 4
    else: row, first = [common[i] for i in dice.integers(0, 90, 40)], 99
    if real: row += [common[i] for i in dice.integers(0, 90, 20)]
    for i, s in enumerate(row):
        w = f.getlength(s)
        if x + w > PW - 26: break
        d.text((x, y + dice.normal() * 1.4), s, font=f, fill=255, anchor="lm")
        if real and first <= i < first + len(real): d2.text((x, y), s, font=f, fill=255, anchor="lm")
        x += w + (9 if real and first <= i < first + len(real) else 6)
a = np.zeros((PH, PW, 3), np.uint8); deep = np.asarray(im).astype("f") / 255; e = distance_transform_edt(deep > .4); a[..., 0] = np.clip(255 * (1 - gaussian_filter(np.where(deep > .6, np.clip(e / 3.2, 0, 1), deep * .4), .9)), 0, 255); a[..., 1] = gaussian_filter(np.asarray(mark).astype("f"), 1.0)
Image.fromarray(a).save(f"{OUT}/prism.png")

# ---- the enemy's letter ----
LW, LH = 900, 1300; im = Image.new("L", (LW, LH)); d = ImageDraw.Draw(im); f = font("noto-sans-phoenician", 46); words = " . ".join(LINES).replace(".", " ").split()
for i in range(17):
    s = " ".join(words[k] for k in dice.integers(0, len(words), 7)); write(d, s, LW - 80, 110 + i * 66, f, .05, .03) if i < 15 else None
im = np.asarray(im).copy(); im[:, :70] = 0; Image.fromarray(im).save(f"{OUT}/letter.png"); print("relics written:", {k: hex(ord(v)) for k, v in named.items()}, len(pool), "signs")
