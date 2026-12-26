"""What is written in this film: the page of John 12, the rim of the silver coin, and the cargo list on papyrus.

    python assets/pages.py OUT_DIR        # needs pillow, numpy, scipy

page.png     R: ink, G: the word "nard" (it turns to gold), B: the red verse numbers | page.json: where that word stands (millimetres from the top left)
legend.png   letters round a coin: TI CAESAR DIVI AVG F AVGVSTVS, the denarius of Tiberius
papyrus.png  the sheet, colour; the words are those of the Muziris papyrus (SB XVIII 13167): "of Gangetic nard, 60 boxes", 45 talents. The handwriting is ours
Text of the page: World English Bible, public domain
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); GAR = os.path.join(HERE, "fonts/eb-garamond-latin-400-normal.ttf"); GAR6 = os.path.join(HERE, "fonts/eb-garamond-latin-600-normal.ttf")
GREEK = next(p for p in ("/usr/share/fonts/truetype/freefont/FreeSerif.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf") if os.path.exists(p))
os.makedirs(OUT, exist_ok=True); dice = np.random.default_rng(12)
VERSES = [(1, "Then six days before the Passover, Jesus came to Bethany, where Lazarus was, who had been dead, whom he raised from the dead."), (2, "So they made him a supper there. Martha served, but Lazarus was one of those who sat at the table with him."), (3, "Mary, therefore, took a pound of ointment of pure nard, very precious, and anointed the feet of Jesus, and wiped his feet with her hair. The house was filled with the fragrance of the ointment."), (4, "Then Judas Iscariot, Simon\u2019s son, one of his disciples, who would betray him, said,"), (5, "\u201cWhy wasn\u2019t this ointment sold for three hundred denarii, and given to the poor?\u201d"), (6, "Now he said this, not because he cared for the poor, but because he was a thief, and having the money box, used to steal what was put into it."), (7, "But Jesus said, \u201cLeave her alone. She has kept this for the day of my burial."), (8, "For you always have the poor with you, but you don\u2019t always have me.\u201d")]


def page():
    MM, W, H = 14, 170, 250; w, h = W * MM, H * MM; ink, gold, red = (Image.new("L", (w, h), 0) for _ in range(3)); I, G, R = map(ImageDraw.Draw, (ink, gold, red)); size = 7.6; f = ImageFont.truetype(GAR, round(size * MM)); small = ImageFont.truetype(GAR6, round(size * 0.56 * MM)); head = ImageFont.truetype(GAR6, round(6.0 * MM)); big = ImageFont.truetype(GAR6, round(23 * MM))
    left, right, y, step = 17 * MM, (W - 15) * MM, 38 * MM, round(size * 1.24 * MM); I.text((w / 2, 17 * MM), "JOHN", font=head, fill=235, anchor="mm"); I.line([(left, 24 * MM), (right, 24 * MM)], fill=190, width=4); R.text((left - 2 * MM, y - 8 * MM), "12", font=big, fill=255, anchor="lt"); indent = left + 30 * MM; x = indent; row = 0; spot = None; sp = f.getlength(" "); words = []
    for n, t in VERSES: words += [("#", str(n))] + [("w", q) for q in t.split(" ")]
    line, lines, room = [], [], lambda r: right - (indent if r < 2 else left); used = 0.0
    for kind, q in words:
        l = (small.getlength(q) + 1.0 * MM) if kind == "#" else f.getlength(q) + sp
        if used + l - sp > room(len(lines)): lines.append(line); line, used = [], 0.0
        line.append((kind, q, l)); used += l
    lines.append(line)
    for r, line in enumerate(lines):
        x0 = indent if r < 2 else left; extra = (room(r) - sum(l for _, _, l in line) + sp) / max(1, len(line) - 1) if r + 1 < len(lines) else 0; x = x0; base = y + r * step
        for kind, q, l in line:
            if kind == "#": R.text((x, base - 2.4 * MM), q, font=small, fill=255, anchor="ls")
            else:
                core = q.strip(",.\u201c\u201d")
                if core == "nard": G.text((x, base), core, font=f, fill=255, anchor="ls"); a = f.getbbox(core, anchor="ls"); spot = ((x + (a[0] + a[2]) / 2) / MM, (base + (a[1] + a[3]) / 2) / MM, (a[2] - a[0]) / MM); I.text((x + f.getlength(core), base), q[len(core):], font=f, fill=240, anchor="ls")
                else: I.text((x, base), q, font=f, fill=240, anchor="ls")
            x += l + extra
    a = np.stack([np.asarray(q).astype("f") for q in (ink, gold, red)], -1); wear = gaussian_filter(dice.standard_normal((h, w)), 5); a[..., 0] *= np.clip(1 + 1.2 * wear, .72, 1.05); a[..., 2] *= .9; Image.fromarray(np.clip(gaussian_filter(a, (.7, .7, 0)), 0, 255).astype(np.uint8)).save(f"{OUT}/page.png"); json.dump({"x": spot[0], "y": spot[1], "wide": spot[2], "w": W, "h": H}, open(f"{OUT}/page.json", "w")); print("page: nard stands at", [round(v, 1) for v in spot], "mm,", len(lines), "lines")


def legend():
    N = 1400; out = np.zeros((N, N), "f"); face = ImageFont.truetype(GAR6, 190); text = "TI\u00b7CAESAR\u00b7DIVI\u00b7AVG\u00b7F\u00b7AVGVSTVS"; a = math.radians(-128); wide = [face.getlength(c) + 16 for c in text]; k = math.radians(256) / sum(wide)
    for c, l in zip(text, wide):
        a += l * k / 2; g = Image.new("L", (N, N), 0); ImageDraw.Draw(g).text((N / 2, N / 2 - .800 * N / 2), c, font=face, fill=255, anchor="mm"); out = np.maximum(out, np.asarray(g.rotate(-math.degrees(a), resample=Image.BICUBIC, center=(N / 2, N / 2))).astype("f")); a += l * k / 2
    Image.fromarray(np.clip(gaussian_filter(out, 1.6), 0, 255).astype(np.uint8)).save(f"{OUT}/legend.png")


def papyrus():
    MM, W, H = 9, 250, 150; w, h = W * MM, H * MM; grain = lambda sy, sx, s: (lambda q: q / q.std())(gaussian_filter(np.random.default_rng(s).standard_normal((h, w)), (sy, sx))); f = .55 * grain(1.0, 160, 1) + .40 * grain(110, 1.2, 2) + .35 * grain(4, 260, 3) + .5 * grain(60, 80, 4); base = np.array([206, 171, 112.0]); col = base[None, None] * (1 + .085 * f[..., None]); seams = np.abs(((np.arange(w) / MM + 3 * np.sin(np.arange(h)[:, None] / 300)) % 26) - 13) < .35; col[seams] *= .93
    text = Image.new("L", (w, h), 0); D = ImageDraw.Draw(text); face = ImageFont.truetype(GREEK, round(10.5 * MM))
    rows = ["\u0395\u03A1\u039C\u0391\u03A0\u039F\u039B\u039B\u03A9\u039D\u0399 \u03A0\u039B\u039F\u0399\u03A9\u0399", "\u039D\u0391\u03A1\u0394\u039F\u03A5 \u0393\u0391\u039D\u0393\u0399\u03A4\u0399\u039A\u0397\u03F9", "\u039A\u0399\u03F9\u03A4\u03A9\u039D  \u039E", "\u03A4\u0391\u039B\u0391\u039D\u03A4\u0391  \u039C\u0395", "\u0395\u039B\u0395\u03A6\u0391\u039D\u03A4\u039F\u03F9 \u03A5\u0393\u0399\u039F\u03A5\u03F9", "\u03A3\u03A7\u0399\u0394\u03A9\u039D"]; y = 22 * MM
    for r in rows:
        x = (16 + dice.uniform(-1, 1)) * MM
        for c in r: D.text((x, y + dice.uniform(-.5, .5) * MM), c.replace("\u03A3", "\u03F9"), font=face, fill=int(dice.uniform(205, 255)), anchor="ls"); x += face.getlength(c) + dice.uniform(.5, 1.4) * MM
        y += 21 * MM
    t = np.asarray(text).astype("f") / 255; dy, dx = (gaussian_filter(dice.standard_normal((h, w)), 9) for _ in range(2)); yy, xx = np.mgrid[0:h, 0:w]; t = map_coordinates(t, [yy + dy / dy.std() * 1.6, xx + dx / dx.std() * 1.6], order=1); t = gaussian_filter(t, .9) * np.clip(1 + .30 * gaussian_filter(dice.standard_normal((h, w)), 3) * 6, .55, 1.1); col = col * (1 - .86 * t[..., None]) + np.array([34, 24, 18.0]) * (.86 * t[..., None])
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(f"{OUT}/papyrus.png")


page(); legend(); papyrus()
