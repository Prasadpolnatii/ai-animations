"""The letter to Sardis, Revelation 3:1-6, as ink on papyrus.    python assets/papyrus.py

Text: Westcott and Hort 1881 (public domain, https://biblehub.com/wh/revelation/3.htm). Written the way books were written then: capitals only, no spaces,
no accents, sigma like a C, epsilon and omega round. Font: GFS Neohellenic (SIL Open Font License), every letter a little different, as from a hand.
sardis-roll.png: the whole letter on the strip that unrolls over the map; sheet.png: the same on one sheet; wake.png: 3:2 from very near. White is papyrus, black is ink.
"""
import pathlib
import unicodedata

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "letters"
TEXT = """Καὶ τῷ ἀγγέλῳ τῆς ἐν Σάρδεσιν ἐκκλησίας γράψον Τάδε λέγει ὁ ἔχων τὰ ἑπτὰ πνεύματα τοῦ θεοῦ καὶ τοὺς ἑπτὰ ἀστέρας Οἶδά σου τὰ ἔργα ὅτι ὄνομα ἔχεις ὅτι ζῇς καὶ νεκρὸς εἶ |
γίνου γρηγορῶν | καὶ στήρισον τὰ λοιπὰ ἃ ἔμελλον ἀποθανεῖν οὐ γὰρ εὕρηκά σου ἔργα πεπληρωμένα ἐνώπιον τοῦ θεοῦ μου μνημόνευε οὖν πῶς εἴληφας καὶ ἤκουσας καὶ τήρει καὶ μετανόησον
ἐὰν οὖν μὴ γρηγορήσῃς | ἥξω ὡς κλέπτης | καὶ οὐ μὴ γνῷς ποίαν ὥραν ἥξω ἐπὶ σέ ἀλλὰ ἔχεις ὀλίγα ὀνόματα ἐν Σάρδεσιν ἃ οὐκ ἐμόλυναν τὰ ἱμάτια αὐτῶν καὶ περιπατήσουσιν μετ ἐμοῦ ἐν
λευκοῖς ὅτι ἄξιοί εἰσιν ὁ νικῶν οὕτως περιβαλεῖται ἐν ἱματίοις λευκοῖς καὶ οὐ μὴ ἐξαλείψω τὸ ὄνομα αὐτοῦ ἐκ τῆς βίβλου τῆς ζωῆς καὶ ὁμολογήσω τὸ ὄνομα αὐτοῦ ἐνώπιον τοῦ πατρός
μου καὶ ἐνώπιον τῶν ἀγγέλων αὐτοῦ ὁ ἔχων οὖς ἀκουσάτω τί τὸ πνεῦμα λέγει ταῖς ἐκκλησίαις"""


def capitals(s):
    return "".join(c for c in unicodedata.normalize("NFD", s).upper() if "Α" <= c <= "Ω" or c == "|")


def font(name, size, cache={}):
    p = pathlib.Path("/tmp") / f"{name}.ttf"
    if name not in cache:
        t = TTFont(HERE / "fonts" / f"{name}.woff2"); t.flavor = None; t.save(p); cache[name] = 1
    return ImageFont.truetype(str(p), size)


def glyph(c, size, rng):
    """One letter as a picture, drawn four times larger than needed."""
    n = size * 2; im = Image.new("L", (n, n), 0); d = ImageDraw.Draw(im); g, l = font("gfs-neohellenic-greek-400-normal", size), font("gfs-neohellenic-latin-400-normal", size)
    cap = g.getbbox("Η"); base = n // 2 + (cap[3] - cap[1]) // 2 - cap[3]
    if c in "ΣΕ":
        b = l.getbbox("C"); d.text(((n - b[2] - b[0]) / 2, base), "C", font=l, fill=255)
        if c == "Ε": y = n // 2; d.line((n / 2 - (b[2] - b[0]) * .42, y, n / 2 + (b[2] - b[0]) * .38, y - size * .015), fill=255, width=max(2, size // 17))
    elif c == "Ω":
        o = g.getbbox("ω"); k = 1.42; big = font("gfs-neohellenic-greek-400-normal", int(size * k)); o = big.getbbox("ω"); d.text(((n - o[2] - o[0]) / 2, n / 2 - (o[1] + o[3]) / 2), "ω", font=big, fill=255)
    else:
        b = g.getbbox(c); d.text(((n - b[2] - b[0]) / 2, base), c, font=g, fill=255)
    return im.rotate(rng.uniform(-2.6, 2.6), resample=Image.BICUBIC, center=(n / 2, n / 2))


def write(lines, w, h, x0, y0, cell, step, size, seed, rough):
    rng = np.random.default_rng(seed); page = Image.new("L", (w, h), 0)
    for j, line in enumerate(lines):
        x = x0 + rng.uniform(-.12, .12) * cell
        for c in line:
            s = size * rng.uniform(.96, 1.05); a = glyph(c, int(s), rng); wide = {"Ι": .56, "Μ": 1.18, "Ω": 1.22, "Φ": 1.12, "Ρ": .88, "Ε": .88, "Σ": .90}.get(c, 1.0) * cell
            page.paste(255, (int(x + wide / 2 - a.width / 2), int(y0 + step * j - a.height / 2 + rng.uniform(-.025, .025) * size)), a); x += wide
    ink = np.asarray(page).astype("f") / 255; noise = lambda s, k: gaussian_filter(rng.standard_normal((h, w)).astype("f"), s) * s * 3.5 * k
    Y, X = np.mgrid[0:h, 0:w].astype("f"); ink = map_coordinates(ink, [Y + noise(size / 9, rough), X + noise(size / 9, rough)], order=1); soft = gaussian_filter(ink, size / 60)
    edge = np.clip((soft - .42 + .10 * np.clip(noise(size / 26, 1), -1, 1)) * 7 + .5, 0, 1); dry = np.clip(.90 + .16 * np.clip(noise(size / 5, 1), -1, 1) + .10 * np.clip(noise(size / 40, 1), -1, 1), .45, 1)
    return 1 - edge * dry


def breaks(text, n):
    out, line = [], ""
    for c in text:
        if c == "|" or len(line) == n:
            if line: out.append(line)
            line = "" if c == "|" else c
        else: line += c
    return out + ([line] if line else [])


def save(a, name):
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(OUT / name, optimize=True); print(name, a.shape[::-1], (OUT / name).stat().st_size // 1024, "KB")


all_ = capitals(TEXT); assert len(all_.replace("|", "")) == 645
lines = breaks(all_.replace("|", ""), 12); w, h = 768, 5890; step = (h - 260) / len(lines); save(write(lines, w, h, 74, 150, 52, step, 78, 3, .5), "sardis-roll.png")
lines = breaks(all_, 21); w, h = 2200, 2800; step = (h - 420) / len(lines); print(len(lines), "lines"); save(write(lines, w, h, 200, 230, 86, step, 84, 5, .5), "sheet.png")
near = ["ΟΝΟΜΑΕΧΕΙΣΟΤΙ", "ΖΗΣΚΑΙΝΕΚΡΟΣΕΙ", "ΓΙΝΟΥΓΡΗΓΟΡΩΝ", "ΚΑΙΣΤΗΡΙΣΟΝΤΑ", "ΛΟΙΠΑΑΕΜΕΛΛΟΝ"]; save(write(near, 3600, 1900, 170, 210, 252, 370, 340, 8, .45), "wake.png")
