"""The page of the newspaper of 1 June 1954 with the advertisement, and the page of a medieval Bible with the same verse.

    python3 assets/paper.py REGULAR.ttf BOLD.ttf KETER.ttf isaiah40.json isaiah39.json   # -> assets/letters/{news,codex}.png (distance to the edge of the ink, 128 = on the edge), codex.json, stand-codex.bin (solid letters), years.png

The words of the advertisement are those that were printed in the Wall Street Journal under "Miscellaneous for Sale". The other small advertisements are invented. FONTS: a folder with a serif typeface
(Tinos/Liberation Serif, OFL); KETER: KeterAramTsova.ttf of the Culmus project, drawn after the Aleppo Codex (about 930).
"""
import io, json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

import solids

OUT = pathlib.Path(__file__).resolve().parent / "letters"; reg, bold, keter = sys.argv[1], sys.argv[2], sys.argv[3]; V = json.load(open(sys.argv[4]))
sdf = lambda b, r: np.clip(128 + (edt(b) - edt(~b)) * (127 / r), 0, 255).astype(np.uint8)


def news():
    """Three columns of small advertisements; 150 x 210 mm, 22 points a millimetre."""
    K = 22; W, H = 150, 210; im = Image.new("L", (W * K, H * K), 0); d = ImageDraw.Draw(im); f = lambda p, mm: ImageFont.truetype(p, int(mm * K)); CW, X = 45.0, [3.5, 52.5, 101.5]
    def para(x, y, text, font, lead, first=0.0, justify=True):
        words, line, out = text.split(), [], []
        for w in words:
            if d.textlength(" ".join(line + [w]), font=font) / K > CW - (first if not out else 0): out.append(line); line = [w]
            else: line.append(w)
        out.append(line)
        for i, L in enumerate(out):
            x0 = x + (first if i == 0 else 0); free = CW - (x0 - x) - sum(d.textlength(w, font=font) for w in L) / K; gap = free / max(1, len(L) - 1) if justify and i < len(out) - 1 else d.textlength(" ", font=font) / K
            for w in L: d.text((x0 * K, y * K), w, font=font, fill=255, anchor="ls"); x0 += d.textlength(w, font=font) / K + gap
            y += lead
        return y
    body, strong, head = f(reg, 3.05), f(bold, 3.05), f(bold, 4.7)
    for x in X[1:]: d.line([((x - 2.0) * K, 2 * K), ((x - 2.0) * K, (H - 2) * K)], fill=255, width=int(.16 * K))
    other = [("OFFICE DESKS,", "oak, twelve pieces, in good order, from a house that is closing. To be seen on weekdays."), ("COPPER WIRE,", "eight tons on reels, for immediate delivery anywhere in the East."), ("SAILING BOAT,", "thirty feet, sound hull, new canvas. Owner goes abroad."), ("STEEL SHELVES,", "two hundred feet, grey, taken down and ready to load."), ("PRINTING PRESS,", "one, with all its type, still in use every day."), ("GRANDFATHER CLOCK,", "walnut, runs well, strikes the hours. No dealers, please."), ("ADDING MACHINES,", "nine, checked and cleaned, one year old."), ("A PIANO,", "upright, little played, for a school or a church."), ("WAREHOUSE SCALES,", "up to five tons, with papers."), ("TYPEWRITERS,", "forty, as they stand. The whole lot or none.")]
    rng = np.random.default_rng(54)
    for c, x in enumerate(X):
        y = 8.0; k = c * 3
        if c == 1:
            for _ in range(2): a, b = other[k % 10]; k += 1; y = para(x, y, a + " " + b + f" Box F {rng.integers(110, 990)}.", body, 3.9) + 1.6; d.line([((x + 12) * K, (y - 1.2) * K), ((x + CW - 12) * K, (y - 1.2) * K)], fill=255, width=int(.14 * K)); y += 3.2
            y += 3.0; d.line([(x * K, (y - 6.0) * K), ((x + CW) * K, (y - 6.0) * K)], fill=255, width=int(.35 * K)); d.text(((x + CW / 2) * K, y * K), "MISCELLANEOUS", font=head, fill=255, anchor="ms"); y += 5.4; d.text(((x + CW / 2) * K, y * K), "FOR SALE", font=head, fill=255, anchor="ms"); y += 2.6; d.line([(x * K, y * K), ((x + CW) * K, y * K)], fill=255, width=int(.35 * K)); y += 6.4; top = y - 3
            for i, L in enumerate(["\u201cThe Four Dead Sea", "Scrolls\u201d"]): d.text(((x + CW / 2) * K, y * K), L, font=f(bold, 4.3), fill=255, anchor="ms"); y += 5.0
            y = para(x, y + .6, "Biblical Manuscripts dating back to at least 200 BC, are for sale. This would be an ideal gift to an educational or religious institution by an individual or group.", body, 4.0, 3.0); d.text(((x + CW) * K, y * K), "Box F 206, The Wall Street Journal.", font=f(reg, 2.85), fill=255, anchor="rs"); y += 2.6; d.line([(x * K, y * K), ((x + CW) * K, y * K)], fill=255, width=int(.35 * K)); y += 5; print("ad from", round(top, 1), "to", round(y, 1), "column", x)
        while y < H - 14:
            a, b = other[k % 10]; k += 1; y = para(x, y, a + " " + b + f" Box F {rng.integers(110, 990)}.", body, 3.9) + 1.6; d.line([((x + 12) * K, (y - 1.2) * K), ((x + CW - 12) * K, (y - 1.2) * K)], fill=255, width=int(.14 * K)); y += 3.2
    Image.fromarray(sdf(np.asarray(im) > 110, .45 * K)).save(OUT / "news.png", optimize=True)


def codex():
    """A page in three columns, 230 x 290 mm, in the hand of the Aleppo Codex. The verse stands in the middle column."""
    K = 14; W, H = 230, 290; im = Image.new("L", (W * K, H * K), 0); d = ImageDraw.Draw(im); font = ImageFont.truetype(keter, int(7.0 * K)); CW, X = 58.0, [215.0, 144.5, 74.0]; words = [w for v in json.load(open(sys.argv[5]))["he"] + V for w in v.split() if w not in ("\u05e1", "\u05e4", "{\u05e1}", "{\u05e4}") and "[" not in w]; line = "\u05d5\u05d3\u05d1\u05e8 \u05d0\u05dc\u05d4\u05d9\u05e0\u05d5 \u05d9\u05e7\u05d5\u05dd \u05dc\u05e2\u05d5\u05dc\u05dd".split(); n = lambda s: d.textlength(s, font=font) / K; key = " ".join(words).index(" ".join(line)); q = len(" ".join(words)[:key].split()); before, after = words[:q], words[q + 4:]; ROWS, TOP, LEAD = 26, 26.0, 9.6; at = 15
    def fill(ws, back=False):
        L, out = [], []
        for w in (ws[::-1] if back else ws):
            t = [w] + L if back else L + [w]
            if n(" ".join(t)) > CW - 3: out.append(L); L = [w]
            else: L = t
        return out + [L]
    up = fill(before, True)[:at + ROWS]; down = fill(after)[:ROWS - at - 1 + ROWS]; cols = [up[at:at + ROWS][::-1], up[:at][::-1] + [line] + down[:ROWS - at - 1], down[ROWS - at - 1:]]; cols[0] = [[]] * (ROWS - len(cols[0])) + cols[0]; spots = []
    for x, C in zip(X, cols):
        for i, L in enumerate(C[:ROWS]):
            if not L: continue
            y = TOP + LEAD * (i + 1); free = CW - sum(n(w) for w in L); gap = min(9.0, free / max(1, len(L) - 1)); xx = x
            for w in L:
                if L is line:
                    z = xx
                    for ch in w: a = n(ch); Q = 40; big = ImageFont.truetype(keter, int(int(7.0 * K) * Q / K)); m = Image.new("L", (14 * Q, 18 * Q), 0); ImageDraw.Draw(m).text((3 * Q, 12 * Q), ch, font=big, fill=255, anchor="ls"); m = np.asarray(m) > 110; ys, xs = np.nonzero(m); wd = (xs.max() + 1 - xs.min()) / Q; spots.append((ch, z - a + xs.min() / Q - 3 + wd / 2, y, solids.body(m[ys.min():ys.max() + 1, xs.min():xs.max() + 1], Q, -wd / 2, 12 - ys.min() / Q, 1.6, .17))); d.text(((z - a) * K, y * K), ch, font=font, fill=255, anchor="ls"); z -= a
                    xx -= n(w) + gap
                else: d.text((xx * K, y * K), w, font=font, fill=255, anchor="rs"); xx -= n(w) + gap
    Image.fromarray(sdf(np.asarray(im) > 110, .7 * K)).save(OUT / "codex.png", optimize=True); json.dump({"w": W, "h": H, "line": [round(TOP + LEAD * (at + 1), 2)], "letters": [[round(x, 2), round(y, 2)] for _, x, y, _ in spots]}, open(OUT / "codex.json", "w")); solids.save(OUT / "stand-codex.bin", [(x, y, *b) for _, x, y, b in spots]); print("codex line at", TOP + LEAD * (at + 1), "x", spots[0][1], spots[-1][1], len(spots), "letters")


def years():
    """The centuries between the two books, to be let into the table: one under the other, 120 x 30 mm each."""
    K = 8; L = ["AD 900", "800", "700", "600", "500", "400", "300", "200", "100", "AD 1", "100 BC"]; f = instantiateVariableFont(TTFont(OUT.parent.parent / "public/fonts/Montserrat-latin.woff2"), {"wght": 700}); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); font = ImageFont.truetype(b, 24 * K)
    im = Image.new("L", (120 * K, 30 * K * len(L)), 0); d = ImageDraw.Draw(im)
    for i, s in enumerate(L): d.text((60 * K, (30 * i + 24) * K), s, font=font, fill=255, anchor="ms")
    Image.fromarray(sdf(np.asarray(im) > 110, 1.2 * K)).save(OUT / "years.png", optimize=True)


news(); codex(); years()
