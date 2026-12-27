"""Words written into the sand.    python3 assets/lettering.py public/fonts assets/letters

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


# ---- words that a finger writes into the sand: how far every point is from the edge of its letter (0.5 = on it) ----
from scipy.ndimage import distance_transform_edt
def words(names, out, w=1600, h=400):
    D = []
    for k in names:
        im = Image.new("L", (w, h), 0); size = 330
        while True:
            q = font(size); b = q.getbbox(k)
            if b[2] - b[0] < w - 90 and b[3] - b[1] < h - 90: break
            size -= 6
        ImageDraw.Draw(im).text(((w - (b[2] - b[0])) / 2 - b[0], (h - (b[3] - b[1])) / 2 - b[1]), k, font=q, fill=255); a = np.asarray(im) > 128
        n = gaussian_filter(np.random.default_rng(3).standard_normal((h, w)), 14) * 60; Y, X = np.mgrid[0:h, 0:w].astype("f"); a = map_coordinates(a.astype("f"), [Y + n, X + n], order=1) > .5
        D.append(np.clip(.5 + (distance_transform_edt(a) - distance_transform_edt(~a)) / 90, 0, 1))
    Image.fromarray((np.stack(D, -1) * 255).astype(np.uint8)).save(f"{OUT}/{out}.png", optimize=True); print(out, "written")


words(("ROME", "SYRACUSE", "CARTHAGE"), "sand-names")
words(("LIKE", "SHARE", "SUBSCRIBE"), "sand-end")
