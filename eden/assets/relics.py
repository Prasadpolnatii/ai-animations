"""Things carved, printed or shown on a screen, drawn as pictures the engine reads:

    python assets/relics.py FONT_DIR OUT_DIR

  door.png   the two leaves of the gate: a great tree across both of them (R height, G gilding), 1 cm a point
  palm.png   the palm carved on each pylon (R height)
  page-left, page-right, page-any .png   the last two pages of a Bible, Revelation 22 in the World English Bible (public
             domain), and a page to leaf past (R ink, G the words "the tree of life"); page-close.png: those words, four times finer
"""
import json, math, os, sys
import cv2, numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

FONTS, OUT = sys.argv[1], sys.argv[2]


def raised(mask, r):
    """Rounds a flat shape off toward its edges, over r points."""
    d = cv2.distanceTransform((mask > 0).astype(np.uint8), cv2.DIST_L2, 5); x = np.clip(d / r, 0, 1); return np.sqrt(np.clip(1 - (1 - x) ** 2, 0, 1))


def leaf(m, x, y, a, l, w):
    t = np.linspace(0, 1, 14); half = w * np.sin(np.pi * t ** 0.8) * 0.5; c, s = math.cos(a), math.sin(a); up = [(x + c * u * l - s * h, y + s * u * l + c * h) for u, h in zip(t, half)]; dn = [(x + c * u * l + s * h, y + s * u * l - c * h) for u, h in zip(t, half)]
    cv2.fillPoly(m, [np.round(np.array(up + dn[::-1]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)


def door():
    W, H = 1640, 3300; h, gilt = np.zeros((H, W), "f"), np.zeros((H, W), "f"); rng = np.random.default_rng(4); wood, leaves, fruit = (np.zeros((H, W), np.uint8) for _ in range(3)); thick = np.zeros((H, W), "f")
    def bough(x, y, a, l, w, lv, side):                          # a branch that curls in on itself at the end
        n = 26; turn = side * (0.9 + 0.5 * rng.random()) * (1.0 if lv else 0.55); px, py = x, y
        for i in range(n):
            u = i / n; a2 = a + turn * u ** 1.6 * 1.7; nx, ny = px + math.cos(a2) * l / n, py + math.sin(a2) * l / n; r = max(2, w * (1 - 0.72 * u)); cv2.line(wood, (int(px), int(py)), (int(nx), int(ny)), 255, int(r * 2), cv2.LINE_AA); px, py = nx, ny
            if lv and i % 3 == 1 and i > 3:
                for sg in (-1, 1): leaf(leaves, px, py, a2 + sg * (0.75 + 0.25 * rng.random()), 62 - 7 * lv, 27)
            if lv < 2 and i in (8, 14, 20): bough(px, py, a2 - side * (0.75 + 0.3 * rng.random()) * (1 if i != 14 else -1), l * (0.50 - 0.06 * lv), r * 0.62, lv + 1, -side if i != 14 else side)
        cv2.circle(fruit, (int(px), int(py)), 21 - 4 * lv, 255, -1, cv2.LINE_AA)
    base, top = H - 330, 900
    for sg in (-1, 1):
        for k in range(9): cv2.line(wood, (W // 2 + sg * (4 + 5 * k), base), (W // 2 + sg * int(2 + 3.0 * k), 1050), 255, 9, cv2.LINE_AA)
        for k in range(3): bough(W / 2 + sg * 30, base - 20 - 20 * k, math.pi / 2 - sg * (1.15 - 0.33 * k), 330, 24 - 4 * k, 2, -sg)                      # roots
        for k, y in enumerate(np.linspace(base - 480, top, 7)): bough(W / 2 + sg * 20, y, -math.pi / 2 + sg * (1.22 - 0.115 * k), 780 - 48 * k, 34 - 2.6 * k, 0, sg if k % 2 else -sg * 0.9)
    keep = np.zeros((H, W), np.uint8); keep[190:H - 190, 130:W - 130] = 1
    for m, r, z, g in ((wood, 16, 0.62, 0.35), (leaves, 11, 0.44, 1.0), (fruit, 17, 0.80, 1.0)): q = raised(m * keep, r) * z; gilt = np.where(q > h, g * (q > 0.05), gilt); h = np.maximum(h, q)
    def frame(x0, y0, x1, y1, w, z, g):
        m = np.zeros((H, W), np.uint8); cv2.rectangle(m, (x0, y0), (x1, y1), 255, w); q = raised(m, w * 0.45) * z; nonlocal h, gilt; gilt = np.where(q > h, g, gilt); h = np.maximum(h, q)
    for x0, x1 in ((18, W // 2 - 14), (W // 2 + 14, W - 18)):
        frame(x0, 18, x1, H - 18, 26, 0.85, 0.5); frame(x0 + 74, 92, x1 - 74 if x1 < W // 2 else x1 - 74, H - 92, 12, 0.55, 0.9)
    m = np.zeros((H, W), np.uint8)
    for x in (56, W // 2 - 52, W // 2 + 52, W - 56):                                                            # a band of rosettes round each leaf
        for y in range(56, H - 40, 88):
            for k in range(8): leaf(m, x, y, k * math.pi / 4 + 0.39, 31, 17)
            cv2.circle(m, (x, y), 7, 255, -1, cv2.LINE_AA)
    for x0, x1 in ((56, W // 2 - 52), (W // 2 + 52, W - 56)):
        n = 8
        for i in range(1, n):
            for y in (56, H - 56):
                x = x0 + (x1 - x0) * i / n
                for k in range(8): leaf(m, x, y, k * math.pi / 4 + 0.39, 31, 17)
                cv2.circle(m, (int(x), y), 7, 255, -1, cv2.LINE_AA)
    q = raised(m, 7) * 0.5; gilt = np.where(q > h, 1.0, gilt); h = np.maximum(h, q)
    h = cv2.GaussianBlur(h, (0, 0), 1.1); gilt = cv2.GaussianBlur(gilt, (0, 0), 1.0); cv2.imwrite(f"{OUT}/door.png", np.dstack([0 * h, gilt * 255, h * 255]).astype(np.uint8)); print("door", W, H)


def palm():
    W, H = 640, 2600; m, tr = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8); c = W // 2; top = 760
    for y in range(top, H - 60, 46):                                                                          # the trunk, scale over scale
        w = int(48 + 26 * (y - top) / (H - top))
        for sg in (-1, 1): leaf(tr, c + sg * w * 0.05, y + 40, -math.pi / 2 + sg * 0.62, 92, 44)
    for k in range(13):
        a = -math.pi / 2 + (k - 6) * 0.30; px, py = c, top + 20
        for i in range(22):
            u = i / 22; a2 = a + (k - 6) * 0.062 * u * u * 3.0; nx, ny = px + math.cos(a2) * 20, py + math.sin(a2) * 20 + 7 * u * u; cv2.line(m, (int(px), int(py)), (int(nx), int(ny)), 255, max(3, int(9 * (1 - u))), cv2.LINE_AA); px, py = nx, ny
            for sg in (-1, 1): leaf(m, px, py, a2 + sg * 0.85, 60 * (1 - 0.55 * u), 13)
    for sg in (-1, 1):
        for i in range(9): cv2.circle(m, (int(c + sg * (52 + 13 * math.sin(i))), top + 46 + i * 21), 15, 255, -1, cv2.LINE_AA)
    h = np.maximum(raised(m, 8) * 0.75, raised(tr, 14) * 0.85); h[H - 50:H - 18, 60:W - 60] = 0.8; h = cv2.GaussianBlur(h, (0, 0), 1.2); cv2.imwrite(f"{OUT}/palm.png", np.dstack([h * 255] * 3).astype(np.uint8)); print("palm", W, H)


# ---- the page ----
PW, PH = 0.170, 0.250                       # metres
def face(name, size):
    ttf = f"{OUT}/{name}.ttf"
    if not os.path.exists(ttf): f = TTFont(f"{FONTS}/{name}.woff2"); f.flavor = None; f.save(ttf)
    return ImageFont.truetype(ttf, size)


class Page:
    """A page drawn at `scale` points a metre; with `crop`, only that part of it (x0, y0, x1, y1 in metres)."""
    def __init__(self, scale, crop=None):
        self.k, self.crop = scale, crop or (0, 0, PW, PH); size = (round((self.crop[2] - self.crop[0]) * scale), round((self.crop[3] - self.crop[1]) * scale)); self.ink, self.mark = Image.new("L", size), Image.new("L", size); self.d, self.m = ImageDraw.Draw(self.ink), ImageDraw.Draw(self.mark); self.found = []
    def text(self, x, y, t, f, anchor="ls", mark=False):
        q = ((x - self.crop[0]) * self.k, (y - self.crop[1]) * self.k); self.d.text(q, t, font=f, fill=255, anchor=anchor)
        if mark: self.m.text(q, t, font=f, fill=255, anchor=anchor)
    def flow(self, verses, first, x0, x1, y, em, lead, bottom, cap=None):
        """Sets verses as one justified paragraph; returns how many verses fitted."""
        k = self.k; f, n = face("eb-garamond-latin-400-normal", round(em * k)), face("eb-garamond-latin-600-normal", round(em * k * 0.62)); sp = f.getlength(" ") / k; words = []
        for i, v in enumerate(verses):
            if not (cap and i == 0): words.append((str(first + i), n, True, first + i))
            words += [(w, f, False, first + i) for w in v.split()]
        inset, lines = 0, 0
        if cap: big = face("eb-garamond-latin-600-normal", round(lead * 2.55 * k)); self.text(x0, y + lead * 1.0, cap, big); inset = big.getlength(cap) / k + 0.0022
        i = 0; last = first
        while i < len(words) and y <= bottom:
            x = x0 + (inset if lines < 2 else 0); w, j = 0.0, i
            while j < len(words):
                a = words[j][1].getlength(words[j][0]) / k; gap = 0 if j == i else (sp * 0.45 if words[j - 1][2] else sp)
                if x + w + gap + a > x1 and j > i: break
                w += gap + a; j += 1
            if j < len(words) and j - i > 1 and words[j - 1][2]: j -= 1; w -= words[j][1].getlength(words[j][0]) / k + sp          # a verse number stays with its verse
            gaps = sum(1 for q in range(i, j - 1) if not words[q][2]); extra = (x1 - x - w) / gaps if gaps and j < len(words) else 0
            for q in range(i, j):
                t, g, num, vs = words[q]; hit = vs == 2 and not num and self.tree(words, q); self.text(x, y - (em * 0.30 if num else 0), t, g, mark=hit)
                if hit: self.found.append((x, y - em * 0.7, x + g.getlength(t) / k, y + em * 0.25))
                x += g.getlength(t) / k + (sp * 0.45 if num else sp + extra)
            last = words[j - 1][3]; i = j; y += lead; lines += 1
        return last, y, words[i:]
    @staticmethod
    def tree(words, q):
        for s in range(max(0, q - 3), q + 1):
            if [w[0].strip(",.") for w in words[s:s + 4]] == ["the", "tree", "of", "life"]: return True
        return False
    def save(self, name): z = np.zeros((*np.asarray(self.ink).shape, 3), np.uint8); z[..., 2] = np.asarray(self.ink); z[..., 1] = np.asarray(self.mark); cv2.imwrite(f"{OUT}/{name}.png", z); print(name, z.shape[1], z.shape[0])


def pages():
    V = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "verses.json"), encoding="utf8")); k, em, lead, top, low = 14000, 0.00445, 0.00585, 0.0345, 0.2300
    def left(p):
        p.text(PW / 2, 0.0205, "R E V E L A T I O N", face("eb-garamond-latin-400-normal", round(0.0036 * p.k)), "ms"); p.text(0.0165, 0.0205, "1140", face("eb-garamond-latin-400-normal", round(0.0036 * p.k))); return p.flow(V["rev22"][:18], 1, 0.0165, PW - 0.0205, top, em, lead, low, "22")
    p = Page(k); last, _, rest = left(p); p.save("page-left"); a = np.array(p.found); cx, cy = (a[:, 0].min() + a[:, 2].max()) / 2, (a[:, 1].min() + a[:, 3].max()) / 2; box = (cx - 0.034, cy - 0.021, cx + 0.034, cy + 0.021); c = Page(k * 4, box); left(c); c.save("page-close"); json.dump({"words": [cx, cy], "box": box, "marks": a.tolist()}, open(f"{OUT}/page.json", "w"))
    p = Page(k); p.text(PW / 2, 0.0205, "R E V E L A T I O N", face("eb-garamond-latin-400-normal", round(0.0036 * k)), "ms"); p.text(PW - 0.0165, 0.0205, "1141", face("eb-garamond-latin-400-normal", round(0.0036 * k)), "rs"); p.flow(V["rev22"][18:], 19, 0.0205, PW - 0.0165, top, em, lead, low); p.save("page-right")
    p = Page(9000); half = (PW - 0.037 - 0.006) / 2; gen = V["gen2"] + V["gen3"]
    for i, x in enumerate((0.0185, 0.0185 + half + 0.006)): p.flow(gen[i * 13:], 1 + i * 13, x, x + half, 0.030, 0.0034, 0.0043, 0.232)
    p.text(PW / 2, 0.0205, "G E N E S I S", face("eb-garamond-latin-400-normal", round(0.0034 * 9000)), "ms"); p.save("page-any"); print("last verse on the left page:", last, "the words at", round(cx, 4), round(cy, 4), "metres")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); door(); palm(); pages()
