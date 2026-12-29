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
