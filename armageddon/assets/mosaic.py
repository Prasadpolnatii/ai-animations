"""The mosaic floor, one pixel for every little stone: drawn after the real one from Megiddo (about AD 230).

    python assets/mosaic.py OUT_DIR      # -> mosaic.png (what C++ reads), mosaic-look.png (for people)

The inscription is the real wording in the real six lines (edition: L. Di Segni): "The God-loving Akeptous has offered
the table to God Jesus Christ as a memorial." The sacred names are shortened under a bar, as on the original.
The two fish are on the real floor too; the drawing, the borders and the colours are ours.

Each pixel: low 4 bits = colour, high 4 bits = 0 plain, 1 a letter, 2 "God", 3 "Jesus", 4 "Christ".
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw

OUT = sys.argv[1]
W, H = 240, 400
CREAM, WHITE, BLACK, NAVY, STEEL, SKY, BROWN, OCHRE, GOLD, SAND, OLIVE, GONE = range(12)
LOOK = [(226, 214, 190), (240, 234, 220), (44, 42, 44), (58, 72, 92), (104, 124, 142), (164, 180, 188), (140, 98, 70), (190, 146, 84), (222, 184, 108), (206, 184, 150), (116, 118, 88), (150, 132, 108)]
a = np.zeros((H, W), np.uint8); word = np.zeros((H, W), np.uint8); dice = np.random.default_rng(12)
Y, X = np.mgrid[0:H, 0:W]


def rect(x0, y0, x1, y1, c): a[y0:y1, x0:x1] = c


def braid(u, v, wide):
    """Two ropes over and under each other. u runs along the band, v across it."""
    p = 20.0; s = np.sin(2 * np.pi * u / p) * (wide * 0.30); d1, d2 = np.abs(v - s), np.abs(v + s); top = (np.floor((u + p / 4) / (p / 2)) % 2) == 0; c = np.full(u.shape, BLACK, np.uint8)
    def rope(d, inner, outer, on):
        c[on & (d < 3.4)] = BLACK; c[on & (d < 2.6)] = outer; c[on & (d < 1.1)] = inner
    every = np.ones(u.shape, bool); rope(d2, WHITE, STEEL, every); rope(d1, GOLD, OCHRE, every); rope(d2, WHITE, STEEL, top); rope(d1, GOLD, OCHRE, top & (d1 < d2) & (d2 > 3.4)); return c


# the borders
a[:] = CREAM; rect(4, 4, W - 4, H - 4, BLACK); rect(6, 6, W - 6, H - 6, WHITE); band = 16; lo = 9
for flip in (0, 1):
    v = X if flip else Y; u = Y if flip else X; size = W if flip else H
    for at in (lo, size - lo - band):
        m = (v >= at) & (v < at + band) & (u >= lo) & (u < (H if flip else W) - lo); a[m] = braid(u.astype(float), v - at - band / 2 + 0.5, band)[m]
for x in (lo, W - lo - band):
    for y in (lo, H - lo - band): rect(x, y, x + band, y + band, BLACK); rect(x + 2, y + 2, x + band - 2, y + band - 2, OCHRE); rect(x + 5, y + 5, x + band - 5, y + band - 5, CREAM)
e = lo + band + 2; rect(e, e, W - e, H - e, BLACK); rect(e + 2, e + 2, W - e - 2, H - e - 2, CREAM)
mid = 214; rect(e, mid, W - e, mid + 2, BLACK); rect(e, mid + 10, W - e, mid + 12, BLACK); m = (Y >= mid + 2) & (Y < mid + 10) & (X >= e + 2) & (X < W - e - 2); a[m] = np.where(((X + Y) // 4) % 2 == 0, STEEL, WHITE)[m]

# upper half: diamonds, and the fish in their round frame
cx, cy, r = W / 2 - 0.5, 121.5, 72; box = (X >= e + 3) & (X < W - e - 3) & (Y >= e + 3) & (Y < mid - 1); k = np.abs((X - cx) % 18 - 9) + np.abs((Y - cy) % 18 - 9); a[box & (k > 7.6) & (k < 9.6)] = BLACK; a[box & (k <= 4.0)] = OCHRE; a[box & (k <= 1.6)] = WHITE; a[box & (k >= 15.4)] = STEEL
d = np.hypot(X - cx, Y - cy); a[d < r + 6] = CREAM; ang = np.arctan2(Y - cy, X - cx)
ring = (d < r + 3) & (d >= r - 11); a[ring] = braid(ang * (r - 4) * (20 * round(2 * math.pi * (r - 4) / 20) / (2 * math.pi * (r - 4))), d - (r - 4), 14)[ring]; a[(d < r + 5) & (d >= r + 3)] = BLACK; a[(d < r - 11) & (d >= r - 13)] = BLACK; a[d < r - 13] = WHITE


def fish(x0, y0, face):
    x = (X - x0) * face / 40.0; y = (Y - y0) / 13.5; back = 0.98 * np.sqrt(np.clip(1 - np.clip(x, -1, 1) ** 2, 0, 1)) * (0.80 + 0.24 * x); body = (np.abs(x) < 1) & (np.abs(y) < back)
    tail = (x < -0.78) & (x > -1.30) & (np.abs(y) < (-x - 0.70) * 1.55) & (np.abs(y) > (-x - 1.12) * 2.6); fin = ((np.abs(x - 0.02) < 0.36) & (y < 0) & (y > -back - 0.42 * (1 - np.abs(x - 0.02) / 0.36))) | ((np.abs(x + 0.10) < 0.22) & (y > 0) & (y < back + 0.36 * (1 - np.abs(x + 0.10) / 0.22))); s = body | tail | fin
    grown = s.copy()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): grown |= np.roll(np.roll(s, dy, 0), dx, 1)
    a[grown] = BLACK; a[s & (tail | fin)] = STEEL; a[(tail | fin) & (((X + Y) % 4) < 1)] = NAVY; f = y / np.maximum(back, 0.05); a[body & (f < -0.45)] = NAVY; a[body & (f >= -0.45) & (f < -0.02)] = STEEL; a[body & (f >= -0.02) & (f < 0.40)] = SKY; a[body & (f >= 0.40)] = WHITE
    a[body & (np.abs(f) < 0.72) & (((X * face + (Y % 4 // 2) * 2) % 5) == 0) & (x < 0.42)] = NAVY; a[body & (np.abs(f - 0.05) < 0.10) & (x < 0.46)] = GOLD; a[body & (np.abs(x - 0.50 + 0.10 * f * f) < 0.028)] = BLACK; a[body & (x > 0.55) & (f > 0.0)] = SAND; eye = np.hypot((X - x0) * face - 29, Y - y0 + 2.5); a[eye < 3.0] = BLACK; a[eye < 2.1] = WHITE; a[eye < 1.0] = BLACK


fish(cx - 1, cy - 17, 1); fish(cx + 1, cy + 17, -1)
for t in range(14): a[int(cy) + (1 if t % 2 else 0), int(cx) - 13 + 2 * t] = OCHRE

# lower half: the words
LINES = ["ΠΡΟCΗΝΙΚΕΝ", "ΑΚΕΠΤΟΥC", "Η ΦΙΛΟΘΕΟC", "ΤΗΝ ΤΡΑΠΕ", "ΖΑΝ ΘΩ ΙΥ ΧΩ", "ΜΝΗΜΟCΥΝΟΝ"]
GW, GH = 10, 14
S = {  # strokes on a 0..8 by 0..12 grid
    "Π": [[(0, 12), (0, 0), (8, 0), (8, 12)]], "Ρ": [[(0, 12), (0, 0), (5, 0), (7, 2), (7, 4), (5, 6), (0, 6)]], "Ο": [[(3, 0), (5, 0), (8, 4), (8, 8), (5, 12), (3, 12), (0, 8), (0, 4), (3, 0)]], "C": [[(8, 1), (5, 0), (3, 0), (0, 4), (0, 8), (3, 12), (5, 12), (8, 11)]],
    "Η": [[(0, 0), (0, 12)], [(8, 0), (8, 12)], [(0, 6), (8, 6)]], "Ν": [[(0, 12), (0, 0), (8, 12), (8, 0)]], "Ι": [[(4, 0), (4, 12)]], "Κ": [[(0, 0), (0, 12)], [(8, 0), (0, 7)], [(2, 5), (8, 12)]], "Ε": [[(8, 1), (5, 0), (3, 0), (0, 4), (0, 8), (3, 12), (5, 12), (8, 11)], [(0, 6), (6, 6)]],
    "Α": [[(0, 12), (4, 0), (8, 12)], [(1, 8), (7, 8)]], "Τ": [[(0, 0), (8, 0)], [(4, 0), (4, 12)]], "Υ": [[(0, 0), (4, 6), (8, 0)], [(4, 6), (4, 12)]], "Φ": [[(4, -1), (4, 13)], [(2, 3), (6, 3), (8, 5), (8, 7), (6, 9), (2, 9), (0, 7), (0, 5), (2, 3)]], "Λ": [[(0, 12), (4, 0), (8, 12)]],
    "Θ": [[(3, 0), (5, 0), (8, 4), (8, 8), (5, 12), (3, 12), (0, 8), (0, 4), (3, 0)], [(1, 6), (7, 6)]], "Ζ": [[(0, 0), (8, 0), (0, 12), (8, 12)]], "Μ": [[(0, 12), (0, 0), (4, 7), (8, 0), (8, 12)]], "Χ": [[(0, 0), (8, 12)], [(8, 0), (0, 12)]], "Ω": [[(1, 1), (0, 4), (0, 9), (2, 12), (4, 9), (4, 6), (4, 9), (6, 12), (8, 9), (8, 4), (7, 1)]],
}
left, right, top = 50, W - 50, mid + 21; bottom = top + 6 * (GH + 5) + 11; rect(left - 8, top - 6, right + 8, bottom + 4, BLACK); rect(left - 6, top - 4, right + 6, bottom + 2, WHITE); rect(left - 4, top - 2, right + 4, bottom, BLACK); rect(left - 3, top - 1, right + 3, bottom - 1, CREAM)
ink, tag = Image.new("L", (W, H)), Image.new("L", (W, H)); di, dt = ImageDraw.Draw(ink), ImageDraw.Draw(tag)
for n, line in enumerate(LINES):
    widths = [6 if c == " " else 5 if c == "Ι" else 9 for c in line]; gap = 3; total = sum(widths) + gap * (len(line) - 1); x = round(W / 2 - total / 2); y = top + 8 + n * (GH + 5); sacred = {4: 2, 5: 2, 7: 3, 8: 3, 10: 4, 11: 4} if n == 4 else {}
    for i, (c, w) in enumerate(zip(line, widths)):
        if c != " ":
            t = sacred.get(i, 1); ox = x - (2 if c == "Ι" else 0)
            for s in S[c]:
                q = [(ox + px, y + py) for px, py in s]; di.line(q, fill=255, width=2); dt.line(q, fill=t, width=2)
            if t > 1 and i in (4, 7, 10):
                x2 = x + w + gap + widths[i + 1]; di.line([(x, y - 4), (x2 - 1, y - 4)], fill=255, width=2); dt.line([(x, y - 4), (x2 - 1, y - 4)], fill=t, width=2)
        x += w + gap
ink, tag = np.asarray(ink) > 0, np.asarray(tag); a[ink] = BLACK; word[ink] = tag[ink]

# eighteen hundred years: a few stones lost, more toward one corner
from scipy.ndimage import gaussian_filter
n = gaussian_filter(dice.normal(size=(H, W)), 7); n = n / n.std() + 1.5 * np.clip(1 - np.hypot(X - W, Y) / 95, 0, 1) + 1.1 * np.clip(1 - np.hypot(X, Y - H) / 80, 0, 1); lost = (n > 2.35) & ~((X > left - 10) & (X < right + 10) & (Y > top - 8) & (Y < bottom + 6)) & (d > r - 14); a[lost | ((dice.random((H, W)) < 0.004) & ~ink)] = GONE; word[a == GONE] = 0
Image.fromarray(a + 16 * word).save(os.path.join(OUT, "mosaic.png")); look = np.array(LOOK, np.uint8)[a]; Image.fromarray(look).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(OUT, "mosaic-look.png"))
print("mosaic", a.shape, "stones", int((a != GONE).sum()), "letters", int(ink.sum()))
