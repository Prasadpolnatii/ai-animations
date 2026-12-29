"""Everything that is written on things: pencil notes on the backs of the cards, the stamp on the trap.    python3 map/letters.py"""
import pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = pathlib.Path(__file__).resolve().parent.parent; F, O = R / "assets/fonts", R / "assets/letters"
def font(n, s, w=None):
    f = ImageFont.truetype(str(F / n), s)
    if w: f.set_variation_by_axes([w])
    return f
def spaced(d, x, y, s, f, gap, fill=255):
    w = sum(d.textlength(c, f) + gap for c in s) - gap; x -= w / 2
    for c in s: d.text((x, y), c, font=f, fill=fill, anchor="lm"); x += d.textlength(c, f) + gap
im = Image.new("L", (2048, 1024), 0); d = ImageDraw.Draw(im)                      # four notes in pencil: house, trees, sky, sign
for i, s in enumerate(("no. 3  house", "no. 2  trees", "no. 1  sky", "sign")): x, y = (i % 2) * 1024 + 512, (i // 2) * 512 + 230; d.text((x, y), s, font=font("Caveat.ttf", 190, 600), fill=235, anchor="mm"); d.line([x - 330, y + 110, x + 300, y + 98], fill=190, width=7); d.line([x - 60, y + 200, x - 60, y + 128], fill=210, width=7); d.line([x - 84, y + 154, x - 60, y + 126, x - 34, y + 156], fill=210, width=7)
im.filter(ImageFilter.GaussianBlur(1.2)).save(O / "pencil.png")
im = Image.new("L", (3000, 900), 0); d = ImageDraw.Draw(im); spaced(d, 1500, 330, "COPY TRAP", font("Rye-Regular.ttf", 400), 34); d.rectangle([190, 560, 2810, 574], fill=255); d.rectangle([190, 590, 2810, 596], fill=255); spaced(d, 1500, 700, "THE MAPMAKER'S FRIEND", font("JosefinSans.ttf", 128, 700), 30); im.save(O / "stamp.png")

# the covers of the free road maps: eight of them, our own designs
def covers():
    W, H = 512, 1024; sheet = Image.new("RGB", (W * 8, H)); J = lambda s, w=700: font("JosefinSans.ttf", s, w)
    P = [((30, 66, 112), (246, 238, 218), (238, 182, 48)), ((236, 226, 200), (32, 60, 92), (222, 158, 34)), ((52, 104, 88), (246, 238, 218), (240, 196, 80)), ((238, 184, 52), (30, 50, 78), (250, 244, 228)), ((246, 240, 224), (52, 104, 88), (30, 66, 112)), ((74, 122, 158), (250, 244, 228), (240, 196, 80)), ((28, 40, 62), (240, 196, 80), (246, 238, 218)), ((214, 222, 206), (36, 70, 60), (222, 158, 34))]
    N = ["NEW YORK", "OHIO", "MAINE", "VERMONT", "IOWA", "UTAH", "TEXAS", "KANSAS"]
    for i, (bg, a, b) in enumerate(P):
        im = Image.new("RGB", (W, H), bg); d = ImageDraw.Draw(im); d.rectangle([22, 22, W - 22, H - 22], outline=a, width=6); d.text((W / 2, 120), "ROAD MAP", font=J(74), fill=a, anchor="mm"); d.line([90, 176, W - 90, 176], fill=a, width=5)
        f = J(98); f = J(int(98 * min(1, (W - 90) / d.textlength(N[i], f)))); d.text((W / 2, 250), N[i], font=f, fill=b if i % 2 == 0 else a, anchor="mm"); y0 = 340
        if i % 4 == 0:
            for k in range(-9, 10): d.polygon([(W / 2, 640), (W / 2 + k * 52 - 13, y0), (W / 2 + k * 52 + 13, y0)], fill=b)
            d.ellipse([W / 2 - 90, 560, W / 2 + 90, 740], fill=b); d.rectangle([30, 650, W - 30, 850], fill=a); d.polygon([(W / 2 - 16, 650), (W / 2 + 16, 650), (W / 2 + 120, 850), (W / 2 - 120, 850)], fill=bg)
        elif i % 4 == 1:
            d.polygon([(40, 800), (200, 470), (300, 640), (390, 500), (W - 40, 800)], fill=a); d.polygon([(200, 470), (168, 536), (200, 520), (232, 530)], fill=bg); d.line([(60, 850), (200, 760), (330, 800), (W - 60, 700)], fill=b, width=22)
        elif i % 4 == 2:
            for k in range(6): d.line([(40, 420 + k * 74), (W - 40, 380 + k * 74)], fill=a, width=5); d.line([(70 + k * 76, 360), (60 + k * 80, 850)], fill=a, width=5)
            d.line([(50, 820), (240, 640), (300, 520), (W - 50, 400)], fill=b, width=24); d.ellipse([272, 484, 336, 548], fill=b, outline=bg, width=8)
        else:
            d.ellipse([W / 2 - 170, 430, W / 2 + 170, 770], outline=a, width=16); d.polygon([(W / 2, 400), (W / 2 + 46, 600), (W / 2, 800), (W / 2 - 46, 600)], fill=a); d.polygon([(W / 2 - 200, 600), (W / 2, 556), (W / 2 + 200, 600), (W / 2, 644)], fill=b)
        d.text((W / 2, 930), "FREE", font=J(92), fill=b if i % 2 == 0 else a, anchor="mm"); sheet.paste(im, (i * W, 0))
    sheet.save(O / "covers.jpg", quality=93)
covers()
im = Image.new("L", (1024, 1024), 0); d = ImageDraw.Draw(im); d.ellipse([20, 20, 1004, 1004], outline=255, width=26); spaced(d, 512, 470, "GAS", font("JosefinSans.ttf", 400, 700), 30); spaced(d, 512, 730, "FREE MAPS", font("JosefinSans.ttf", 118, 700), 12); im.save(O / "gas.png")

# the two names, line under line: their first letters stand in one column
im = Image.new("L", (3072, 3072), 0); d = ImageDraw.Draw(im); C = 512
for r, s in enumerate(("OTTO", "G.", "LINDBERG", "ERNEST", "ALPERS")):
    y = 256 + r * 560 + 60; f = font("JosefinSans.ttf", 330, 700); d.text((256 + 60, y + 16), s[0], font=f, fill=255, anchor="mm"); x = 256 + 60 + 215
    for c in s[1:]: d.text((x, y + 16), c, font=f, fill=255, anchor="lm"); x += d.textlength(c, f) + 26
im.save(O / "names.png")
im = Image.new("L", (512 * 5, 512), 0); d = ImageDraw.Draw(im)
for i, c in enumerate("OGLEA"): d.text((i * 512 + 256, 256 + 20), c, font=font("JosefinSans.ttf", 400, 700), fill=255, anchor="mm")
im.save(O / "blocks.png")

# the paper of the sale: no names, only what is told
im = Image.new("L", (2100, 2800), 0); d = ImageDraw.Draw(im); T = lambda s: font("SpecialElite-Regular.ttf", s); spaced(d, 1050, 260, "DEED OF SALE", font("Rye-Regular.ttf", 170), 14); d.line([300, 400, 1800, 400], fill=255, width=8); d.line([300, 420, 1800, 420], fill=255, width=3)
for i, s in enumerate(("Delaware County, New York", "", "A parcel of land at the", "crossroads, with the house", "that stands there, is sold", "this day for the sum of")): d.text((250, 560 + i * 150), s, font=T(112), fill=235, anchor="lm")
d.text((1050, 1560), "ONE DOLLAR", font=T(235), fill=255, anchor="mm"); d.line([330, 1680, 1770, 1680], fill=230, width=7)
for i, s in enumerate(("to have and to hold", "from this day on.")): d.text((250, 1860 + i * 150), s, font=T(112), fill=235, anchor="lm")
d.line([250, 2380, 980, 2380], fill=200, width=5); d.line([1160, 2380, 1880, 2380], fill=200, width=5); d.text((615, 2450), "seller", font=T(80), fill=190, anchor="mm"); d.text((1520, 2450), "buyer", font=T(80), fill=190, anchor="mm")
im.filter(ImageFilter.GaussianBlur(.8)).save(O / "deed.png")
# the coin: our own design, as a height map (white is high)
N = 1024; im = Image.new("L", (N * 2, N), 0)
for side in (0, 1):
    c = Image.new("L", (N, N), 60); d = ImageDraw.Draw(c); d.ellipse([8, 8, N - 8, N - 8], fill=170); d.ellipse([52, 52, N - 52, N - 52], fill=70)
    ring = "ONE DOLLAR" if side == 0 else "NEW YORK STATE"; f = font("JosefinSans.ttf", 104, 700)
    for k, ch in enumerate(ring):
        a = (k - (len(ring) - 1) / 2) * (.235 if side == 0 else .205); g = Image.new("L", (200, 200), 0); ImageDraw.Draw(g).text((100, 100), ch, font=f, fill=215, anchor="mm"); g = g.rotate(-a * 57.2958, resample=Image.BICUBIC); import math; c.paste(215, (int(N / 2 + 378 * math.sin(a) - 100), int(N / 2 - 378 * math.cos(a) - 100)), g)
    if side == 0: d.text((N / 2, N / 2 + 60), "1", font=font("Rye-Regular.ttf", 520), fill=225, anchor="mm")
    else:
        d.polygon([(300, 640), (512, 420), (724, 640)], fill=215); d.rectangle([350, 640, 674, 760], fill=200); d.rectangle([480, 670, 544, 760], fill=90); d.polygon([(190, 760), (250, 560), (310, 760)], fill=190); d.polygon([(714, 760), (774, 540), (834, 760)], fill=190); d.rectangle([170, 760, 854, 774], fill=215)
    for k in range(13): a = math.pi * (.62 + .76 * k / 12); d.polygon([(N / 2 + 392 * math.sin(a) + (25 if q % 2 == 0 else 10) * math.sin(q * math.pi / 5), N / 2 - 392 * math.cos(a) - (25 if q % 2 == 0 else 10) * math.cos(q * math.pi / 5)) for q in range(10)], fill=200)
    im.paste(c, (side * N, 0))
im.filter(ImageFilter.GaussianBlur(2.2)).save(O / "coin.png")

# the same name in the lettering of seven decades, always in the same place; and on a telephone, letter by letter
W, H = 1536, 512; im = Image.new("L", (W, H * 8), 0); d = ImageDraw.Draw(im); L_ = [("JosefinSans.ttf", 300, 700, "AGLOE", 26), ("Rye-Regular.ttf", 262, None, "AGLOE", 12), ("Gelasio.ttf", 330, 700, "Agloe", 4), ("SpecialElite-Regular.ttf", 300, None, "AGLOE", 6), ("JosefinSans.ttf", 330, 400, "Agloe", 14), ("Gelasio.ttf", 290, 500, "AGLOE", 22), ("JosefinSans.ttf", 330, 700, "Agloe", 6), ("Caveat.ttf", 360, 700, "Agloe", 2)]
for i, (f, s, w, t, g) in enumerate(L_): spaced(d, W / 2, H * i + H / 2, t, font(f, s, w), g)
im.save(O / "decades.png")
im = Image.new("L", (1024 * 7, 256), 0); d = ImageDraw.Draw(im)
for i, t in enumerate(("1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s")): d.text((1024 * i + 512, 128), t, font=font("JosefinSans.ttf", 210, 700), fill=255, anchor="mm")
im.save(O / "years.png")
inter = lambda s, n="Black": ImageFont.truetype(str(R / "public/fonts" / f"InterDisplay-{n}.otf"), s)
im = Image.new("L", (1536, 512 * 6), 0); d = ImageDraw.Draw(im); f = inter(300, "Bold"); x0 = 768 - d.textlength("Agloe", font=f) / 2
for i in range(6): d.text((x0, 512 * i + 256), "Agloe"[:5 - i], font=f, fill=255, anchor="lm")
im.save(O / "typed.png"); print("cursor", [round((x0 + d.textlength("Agloe"[:5 - i], font=f)) / 1536, 4) for i in range(6)])

# the cover of the folded map
W, H = 1200, 1800; NAVY, CREAM, YEL, MID = (24, 52, 92), (246, 238, 218), (245, 199, 54), (52, 104, 148); im = Image.new("RGB", (W * 2, H * 2), NAVY); d = ImageDraw.Draw(im); J = lambda s, w=700: font("JosefinSans.ttf", s * 2, w); s2 = lambda *a: [2 * q for q in a]
d.rectangle(s2(44, 44, W - 44, H - 44), outline=CREAM, width=12); spaced(d, W, 2 * 150, "ROAD MAP OF", J(76), 24, CREAM); spaced(d, W, 2 * 300, "HIDDEN", J(212), 16, YEL); spaced(d, W, 2 * 490, "STORIES", J(196), 16, YEL); cx, cy, r = W / 2, 990, 330
d.ellipse(s2(cx - r, cy - r, cx + r, cy + r), fill=MID, outline=CREAM, width=14)
for k in (-2, -1, 1, 2): d.arc(s2(cx - r * abs(k) / 2.6, cy - r, cx + r * abs(k) / 2.6, cy + r), 90 if k < 0 else -90, 270 if k < 0 else 90, fill=CREAM, width=7)
for k in (-2, -1, 0, 1, 2): y = cy + k * r / 2.9; hw = math.sqrt(max(0, r * r - (y - cy) ** 2)); d.line(s2(cx - hw, y, cx + hw, y), fill=CREAM, width=7)
road = [(cx - 190, cy + r + 60), (cx - 60, cy + 120), (cx + 70, cy - 60), (cx + 10, cy - 190), (cx + 34, cy - 300)]; ww = [150, 92, 52, 26, 10]
def smooth_(P, n=60):
    o = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3) for a, b, c, e in zip(p0, p1, p2, p3)))
    return o + [P[-1]]
R3 = smooth_([(x, y, w) for (x, y), w in zip(road, ww)]); d.polygon([(2 * (x - w / 2), 2 * y) for x, y, w in R3] + [(2 * (x + w / 2), 2 * y) for x, y, w in reversed(R3)], fill=YEL)
for k in range(8, len(R3), 26): a, b = R3[k], R3[min(len(R3) - 1, k + 13)]; d.line([2 * a[0], 2 * a[1], 2 * b[0], 2 * b[1]], fill=NAVY, width=max(2, int(a[2] * .12)))
for x, h in ((190, 300), (110, 210), (1010, 280), (1100, 190)):
    for l in range(3): y = 1400 - l * h * .28; w = h * (.30 - l * .07); d.polygon([(2 * (x - w), 2 * y), (2 * (x + w), 2 * y), (2 * x, 2 * (y - h * .46))], fill=CREAM)
d.rectangle(s2(44, 1400, W - 44, 1412), fill=CREAM); spaced(d, W, 2 * 1560, "SUBSCRIBE", J(158), 14, CREAM); spaced(d, W, 2 * 1692, "IT IS FREE", J(62), 22, YEL); im.resize((W, H), Image.LANCZOS).save(O / "cover.jpg", quality=95)
