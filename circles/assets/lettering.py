"""The painted words of the first picture: a mask for the brick wall.    python3 assets/lettering.py public/fonts assets/letters

paint.png, paint-end.png  red: how much paint lies there, green: how thick it is (drops run down), blue: fine spray round the letters. 3.0 m wide, 1 pixel = 1.5 mm
"""
import sys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates
FONTS, OUT = sys.argv[1], sys.argv[2]; W, H = 2000, 2600; rng = np.random.default_rng(7)
import glob
f = next(p for p in sorted(glob.glob(FONTS + "/*")) if "ontserrat" in p and p.lower().endswith((".ttf", ".woff2", ".otf")))
if f.endswith(".woff2"):
    from fontTools.ttLib import TTFont
    t = TTFont(f); t.flavor = None; f = "/tmp/montserrat.ttf"; t.save(f)
def font(size):
    q = ImageFont.truetype(f, size)
    try: q.set_variation_by_axes([900])
    except Exception: pass
    return q


def paint(words, out, seed):
    """One sentence, sprayed on a wall by a hurried hand. words: (word, how much of the width it fills)."""
    rng = np.random.default_rng(seed); im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im); y = 60; rows = []
    for word, wide in words:
        s = 100; q = font(s); b = q.getbbox(word); s = min(int(s * W * wide / (b[2] - b[0])), 640); q = font(s); b = q.getbbox(word); x = (W - (b[2] - b[0])) // 2 - b[0]; d.text((x, y - b[1]), word, font=q, fill=255); rows.append((y, y + b[3] - b[1])); y += b[3] - b[1] + 62
    print(out, "rows in metres on the wall, from top to bottom:", ", ".join(f"{{{4.62 - b * .0015:.2f}f, {4.62 - a * .0015:.2f}f}}" for a, b in rows), "used", y, "of", H); a = np.asarray(im).astype("f") / 255
    # a shaking hand: edges wander a little
    n = lambda s, k: gaussian_filter(rng.standard_normal((H, W)), s) * k; Y, X = np.mgrid[0:H, 0:W].astype("f"); a = map_coordinates(a, [Y + n(22, 160) + n(6, 14), X + n(22, 160) + n(6, 14)], order=1); body = np.clip((gaussian_filter(a, 2.2) - .5) * 6 + .5, 0, 1); spray = np.clip(gaussian_filter(a, 26) * 1.25 - .06, 0, 1) * (gaussian_filter(rng.standard_normal((H, W)), .9) * 2.2 + .5 > .62)
    thick = .55 + n(9, 4) + .35 * np.clip(gaussian_filter(body, 9), 0, 1)
    # drops: from the lower edge of the letters straight down
    edge = np.argwhere((body[:-3] > .6) & (body[3:] < .3)); rng.shuffle(edge); drip = np.zeros((H, W), "f")
    for y0, x0 in edge[:46]:
        L = int(rng.gamma(2.0, 62)) + 30; w = rng.uniform(4.5, 8.5); x = float(x0)
        for i in range(L):
            k = i / L; r = w * (1 - .45 * k) if k < .93 else w * 1.25; x += rng.normal(0, .10); cv2.circle(drip, (int(x), int(min(H - 1, y0 + i - 6))), int(round(r)), 1., -1, cv2.LINE_AA)
    drip = gaussian_filter(drip, 1.2); body = np.maximum(body, np.clip(drip * 1.3 - .15, 0, 1)); thick = np.maximum(thick, .95 * drip) * np.clip(body * 1.5, 0, 1); holes = gaussian_filter(rng.standard_normal((H, W)), 2.2) * 5 > 1.35; body = body * np.where(holes & (drip < .3), .25, 1)
    Image.fromarray((np.stack([body, np.clip(thick, 0, 1), np.clip(spray, 0, 1)], -1) * 255).astype(np.uint8)).save(f"{OUT}/{out}.png", optimize=True)


paint((("THE", .50), ("WRITING", .985), ("IS ON", .74), ("THE", .50), ("WALL", .985)), "paint", 7)
paint((("LIKE", .74), ("SHARE", .90), ("SUBSCRIBE", .985)), "paint-end", 8)

# ---- the clay cylinder: what is pressed into it, after the text of Nabonidus' cylinders from Ur ----
from scipy.ndimage import distance_transform_edt
C = "/".join(__file__.split("/")[:-1]) + "/fonts/NotoSansCuneiform.ttf"
NAME = "𒁹𒀭𒂗𒈗𒋀"          # Bel-shar-usur: Belshazzar
ROWS = ["𒁹𒀭𒀝𒉎𒌇 𒈗 𒁷𒌁𒆠 𒍝𒉏 𒂍𒊕𒅍 𒅇 𒂍𒍣𒁕", "𒉌𒁹 𒀭𒎌 𒃲𒎌 𒀀𒈾𒆪 𒂍𒈗𒅆𒃲𒂵𒋛𒊓", "𒅆𒂍𒉪 𒊮 𒂍𒄑𒉡𒃲 𒊮 𒆠𒂊𒋾 𒋾𒅎𒋼𒂗 𒆷𒁉𒊑", "𒀭𒂗𒍪 𒂗 𒀭𒎌 𒊮 𒀭𒂊 𒅇 𒆠𒋾 𒈗 𒀭𒎌", "𒅇 𒊭 " + NAME + " 𒌉 𒊕𒌅𒌑 𒍣𒀉 𒊮𒁉𒅀", "𒁍𒈛𒋾 𒄿𒇻𒋾𒅗 𒃲𒋾 𒊮𒁍𒍑 𒋗𒍑𒆥𒈠", "𒀀𒀀 𒅕𒃻𒀀 𒄭𒋾𒋾 𒆷𒇷𒂊 𒁷 𒇺𒁉", "𒁀𒆷𒌅 𒌓𒈨𒌍 𒊒𒆪𒌅 𒀀𒈾 𒅆𒊑𒅅𒋾 𒋗𒊑𒅗"]
w, rowh = 3072, 190; h = rowh * len(ROWS); im = Image.new("L", (w, h), 0); name = Image.new("L", (w, h), 0); dn = ImageDraw.Draw(name); dc = ImageDraw.Draw(im)
for i, r in enumerate(ROWS):
    q = ImageFont.truetype(C, 150); L = dc.textlength(r, font=q); q = ImageFont.truetype(C, int(150 * min(1.0, (w - 90) / L))); L = dc.textlength(r, font=q); parts = r.split(" "); x = 45; gap = (w - 90 - sum(dc.textlength(p, font=q) for p in parts)) / max(1, len(parts) - 1)
    for p in parts: dc.text((x, i * rowh + rowh * .5), p, font=q, fill=255, anchor="lm"); (dn.text((x, i * rowh + rowh * .5), p, font=q, fill=255, anchor="lm") if p == NAME else None); x += dc.textlength(p, font=q) + gap
m = np.asarray(im).astype("f") / 255 > .5; e = distance_transform_edt(m); deep = np.clip(e / 7, 0, 1) ** .75 * (.75 + .25 * np.clip(e / 16, 0, 1)); deep = gaussian_filter(deep, .8); up = gaussian_filter(m.astype("f"), 5) * (1 - m); lines = np.zeros((h, w), "f")
for i in range(len(ROWS)): lines[i * rowh - (i > 0) * 2 : i * rowh + 3] = 1
Image.fromarray((np.stack([np.clip(np.maximum(deep, .45 * gaussian_filter(lines, 1.2)), 0, 1), np.clip(up * 1.4, 0, 1), gaussian_filter((np.asarray(name) > 128).astype("f"), 1.0)], -1) * 255).astype(np.uint8)).save(OUT + "/clay.png", optimize=True); print("clay.png", w, h, "the name at", np.argwhere(np.asarray(name) > 128).min(0)[::-1] / [w, h], np.argwhere(np.asarray(name) > 128).max(0)[::-1] / [w, h])
# ---- 1, 2, 3: how far every point is from the edge of the figure (0.5 = on it; 1 = 0.12 of the height inside) ----
D = []
for k in "123":
    im = Image.new("L", (512, 640), 0); q = font(620); b = q.getbbox(k); ImageDraw.Draw(im).text(((512 - (b[2] - b[0])) / 2 - b[0], (640 - (b[3] - b[1])) / 2 - b[1]), k, font=q, fill=255); a = np.asarray(im) > 128; D.append(np.clip(.5 + (distance_transform_edt(a) - distance_transform_edt(~a)) / 153, 0, 1))
Image.fromarray((np.stack(D, -1) * 255).astype(np.uint8)).save(OUT + "/digits.png", optimize=True); print("digits.png")
