"""Letters that live inside the 3D scenes, drawn once as white-on-black pictures.

    python assets/lettering.py FONT_DIR OUT_DIR     # needs fonttools, brotli, pillow

The Nabataean is the wording of Aretas IV's own silver coins: "Aretas, king of the Nabataeans, lover of his people".
"""
import math, os, sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

FONTS, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)


def font(name, size):
    ttf = os.path.join(OUT, name.replace(".woff2", ".ttf"))
    if not os.path.exists(ttf):
        f = TTFont(os.path.join(FONTS, name)); f.flavor = None; f.save(ttf)
    return ImageFont.truetype(ttf, size)


NAB, ROMAN, SANS = "noto-sans-nabataean-nabataean-400-normal.woff2", "cinzel-latin-900-normal.woff2", "montserrat-latin-wght-normal.woff2"
H, R, T, M, L, K_, N, B, TT, W, A, HE, M_ = (chr(0x10880 + i) for i in (0x0A, 0x1B, 0x1E, 0x13, 0x11, 0x0E, 0x15, 0x03, 0x0B, 0x08, 0x17, 0x06, 0x12))
LEGEND = [H + R + T + T, M + L + K_, N + B + TT + W, R + H + M_, A + M + HE]


def word(text, name, face=ROMAN, size=300, spacing=0.04, weight=None):
    f = font(face, size)
    if weight:
        f.set_variation_by_axes([weight])
    gap = size * spacing
    widths = [f.getlength(c) for c in text]
    w, h = int(sum(widths) + gap * (len(text) - 1) + size * 0.5), int(size * 1.3)
    im = Image.new("L", (w, h)); d = ImageDraw.Draw(im); x = size * 0.25
    for c, cw in zip(text, widths):
        d.text((x, h * 0.5), c, font=f, fill=255, anchor="lm"); x += cw + gap
    box = im.getbbox(); pad = int(size * 0.12)
    im = im.crop((box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad))
    im.convert("RGB").save(os.path.join(OUT, name + ".png")); print(name, im.size)


def ring(name, n=1536, radius=0.80, size=0.155, start=118, end=-155):
    """The coin's legend, read right to left, so it runs anticlockwise round the head."""
    im = Image.new("L", (n, n)); f = font(NAB, int(n * size))
    letters = []
    for i, w in enumerate(LEGEND):
        letters += list(w) + ([" "] if i < len(LEGEND) - 1 else [])
    widths = [f.getlength(c) if c != " " else n * 0.035 for c in letters]
    total = sum(widths); a = start; span = (start - end)
    for c, w in zip(letters, widths):
        step = span * w / total; mid = a - step / 2; a -= step
        if c == " ":
            continue
        tile = Image.new("L", (int(n * 0.3),) * 2); ImageDraw.Draw(tile).text((n * 0.15, n * 0.15), c, font=f, fill=255, anchor="mm")
        th = math.radians(mid - 180 + 90 + 0); ang = mid
        # mid: compass angle on the coin, clockwise from the top; letters stand with their feet toward the middle
        tile = tile.rotate(-ang, resample=Image.BICUBIC)
        x, y = n / 2 + n / 2 * radius * math.sin(math.radians(ang)), n / 2 - n / 2 * radius * math.cos(math.radians(ang))
        im.paste(255, (int(x - tile.width / 2), int(y - tile.height / 2)), tile)
    im.convert("RGB").save(os.path.join(OUT, name + ".png")); print(name, im.size)


ring("coin-legend")
word("".join(reversed(LEGEND[0])), "aretas-nabataean", NAB, 420, 0.05)
for i, w in enumerate(["IN DAMASCUS", "THE GOVERNOR", "UNDER", "ARETAS", "THE KING"]):
    word(w, f"verse-{i}")
for w in ["PETRA", "JORDAN", "DAMASCUS", "JERUSALEM", "DEAD SEA", "ROME", "CORINTH", "GALATIA", "EPHESUS", "PHILIPPI", "COLOSSAE", "THESSALONICA", "CRETE"]:
    word(w, "map-" + w.lower().replace(" ", "-"), SANS, 220, 0.09, 800)
