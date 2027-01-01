"""The shred of Samuel: 1 Samuel 17:4-5 with the height as the scroll from cave 4 gives it (4QSam-a: four cubits and a span), written again for this film.

    python assets/samuel.py FONTS      # -> assets/letters/samuel.png (red: all words, green: the word "four", blue: the whole measure; 128 = on the edge of the ink), samuel.json (where it stands)

FONTS: the "Ancient Semitic Fonts" of the Culmus project (Yoram Gnat, GPL 2 with font exception). The letters, the breaks and the outline of the shred are ours; only the reading is that of the scroll.
"""
import json, pathlib, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt

FONT = pathlib.Path(sys.argv[1]) / "Hebrew-Square-Habakkuk.ttf"; OUT = pathlib.Path(__file__).resolve().parent / "letters"
W, H, S = 3600, 2400, 2; LINES = ["ממחנות פלשתים גלית", "גבהו ארבע אמות וזרת", "וכובע נחשת על ראשו"]; rng = np.random.default_rng(17)
font = ImageFont.truetype(str(FONT), 262 * S); ink, four, all_ = (np.zeros((H * S, W * S), bool) for _ in range(3)); spot = {}
for n, line in enumerate(LINES):
    y = (560 + 690 * n) * S; x = (3330 - (0 if n == 1 else 40 * n)) * S
    for w in line.split():
        x0 = x
        for c in w:
            im = Image.new("L", (900 * S, 1000 * S), 0); ImageDraw.Draw(im).text((300 * S, 700 * S), c, font=font, fill=255, anchor="ls"); im = im.rotate(float(rng.normal(0, 1.2)), Image.BICUBIC, center=(450 * S, 600 * S)); m = np.asarray(im) > 120; ys, xs = np.nonzero(m); m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; top = int(y - (700 * S - ys.min()) + rng.normal(0, 6) * S); left = max(0, int(x - m.shape[1]))
            for a, on in ((ink, True), (four, w == "ארבע"), (all_, n == 1 and w != "גבהו")):
                if on: a[top:top + m.shape[0], left:left + m.shape[1]] |= m
            x = left - 17 * S
        if n == 1: spot[{"גבהו": "tall", "ארבע": "four", "אמות": "cubits", "וזרת": "span"}[w]] = [x / S / W, x0 / S / W, (y - 250 * S) / S / H, y / S / H]
        x -= 70 * S


def field(b): d = edt(b) - edt(~b); d = cv2.resize(d.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA) / S; return np.clip(128 + d * 6.35, 0, 255).astype(np.uint8)


Image.fromarray(np.dstack([field(ink), field(four), field(all_)])).save(OUT / "samuel.png", optimize=True); (OUT / "samuel.json").write_text(json.dumps(spot)); print(spot)
