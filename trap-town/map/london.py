"""A page of a street atlas: real streets of London (OpenStreetMap contributors, ODbL), in our own print; and about a hundred little streets that are cut out of it, to be taken away in the film.

    python3 map/london.py RAW assets/london        RAW/london.json, london2.json: Overpass answers (streets; water and parks)

x: metres east, z: metres south of 51.5120 N, 0.1180 W; the page shows 2450 m to every side.
page.jpg     the print without those streets      lights.jpg   where the street lamps stand
strips.bin   the streets that were cut out: number of streets; for each: number of points, then x, z (float32)
"""
import json, math, pathlib, sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
RAW, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True); FONTS = pathlib.Path(__file__).resolve().parent.parent / "assets/fonts"
LA, LO, HALF, N = 51.5120, -0.1180, 2450, 8192; KX, KY = 111320 * math.cos(math.radians(LA)), 111250; K = N / (2 * HALF)
xy = lambda g: np.array([((q["lon"] - LO) * KX, (LA - q["lat"]) * KY) for q in g if q]); P = lambda q: np.round((q + HALF) * K * 16).astype(np.int32).reshape(-1, 1, 2)
im = np.full((N, N, 3), (246, 240, 222), np.uint8)
def rings(e):
    if e["type"] == "way": return [xy(e.get("geometry", []))], []
    out, inn, cur = [], [], {}
    for role in ("outer", "inner"):
        parts = [xy(m["geometry"]) for m in e.get("members", []) if m.get("role", "outer") == role and m.get("geometry")]; done = []
        while parts:
            c = parts.pop(0)
            while np.hypot(*(c[0] - c[-1])) > 1:
                for i, q in enumerate(parts):
                    if np.hypot(*(q[0] - c[-1])) < 1: c = np.concatenate([c, q[1:]]); parts.pop(i); break
                    if np.hypot(*(q[-1] - c[-1])) < 1: c = np.concatenate([c, q[::-1][1:]]); parts.pop(i); break
                else: break
            done.append(c)
        (out if role == "outer" else inn).extend(done)
    return out, inn
E2 = json.load(open(RAW / "london2.json"))["elements"]
for kind, col in (("park", (206, 224, 182)), ("water", (158, 200, 220))):
    for e in E2:
        t = e.get("tags", {}); k = "water" if t.get("natural") == "water" else "park"
        if k != kind: continue
        o, i = rings(e); m = [P(r) for r in o if len(r) > 2]
        if m: cv2.fillPoly(im, m, col, cv2.LINE_AA, 4)
        for r in i:
            if len(r) > 2: cv2.fillPoly(im, [P(r)], (246, 240, 222), cv2.LINE_AA, 4)
W = [(xy(e["geometry"]), e["tags"]["highway"].replace("_link", ""), e["tags"].get("name", "")) for e in json.load(open(RAW / "london.json"))["elements"]]; W = [w for w in W if len(w[0]) > 1 and np.abs(w[0]).max() < HALF * 1.2]
length = lambda q: np.hypot(*np.diff(q, axis=0).T).sum(); size = dict(trunk=20, primary=18, secondary=15, tertiary=12.5, unclassified=10, residential=10, living_street=9, pedestrian=8, service=5.5)
# about a hundred short streets, well spread, more of them where the camera comes down
rng = np.random.default_rng(12); C = [(q, h) for q, h, n in W if h in ("residential", "unclassified") and 75 < length(q) < 260 and np.abs(q).max() < 1500]; rng.shuffle(C); cut, mids = [], []
for q, h in C:
    m = q.mean(0); r = np.hypot(*(m - (150, 60))); gap = 95 if r < 420 else 200
    if all(np.hypot(*(m - o)) > gap for o in mids): cut.append(q); mids.append(m)
    if len(cut) == 104: break
gone = {q.tobytes() for q in cut}
def streets(img, scale=1):
    for pas in (0, 1):
        for kinds in (("service",), ("pedestrian", "living_street", "residential", "unclassified"), ("tertiary",), ("secondary",), ("primary", "trunk")):
            for q, h, n in W:
                if h not in kinds or q.tobytes() in gone: continue
                w = size[h]; col = {"trunk": (226, 214, 188), "primary": (232, 221, 197), "secondary": (243, 236, 218)}.get(h, (255, 255, 253)) if pas else (150, 146, 134); cv2.polylines(img, [P(q)], False, col, max(1, round((w if pas else w + 3.6) * K)), cv2.LINE_AA, 4)
streets(im); pic = Image.fromarray(im); d = ImageDraw.Draw(pic); f = ImageFont.truetype(str(FONTS / "JosefinSans.ttf"), 92); f.set_variation_by_axes([700])
for s, la, lo in (("SOHO", 51.5136, -.1365), ("COVENT GARDEN", 51.5117, -.1240), ("HOLBORN", 51.5180, -.1175), ("THE CITY", 51.5145, -.0920), ("WESTMINSTER", 51.4980, -.1330), ("SOUTHWARK", 51.5035, -.0950), ("BLOOMSBURY", 51.5215, -.1290), ("CLERKENWELL", 51.5235, -.1050), ("MAYFAIR", 51.5095, -.1475), ("WATERLOO", 51.5025, -.1140)):
    x, y = ((lo - LO) * KX + HALF) * K, ((LA - la) * KY + HALF) * K; w = sum(d.textlength(c, f) + 26 for c in s); x -= w / 2
    for c in s: d.text((x, y), c, font=f, fill=(44, 62, 96), stroke_width=7, stroke_fill=(250, 246, 234), anchor="lm"); x += d.textlength(c, f) + 26
pic.save(OUT / "page.jpg", quality=92)
L = np.zeros((4096, 4096), np.float32); k = 4096 / (2 * HALF); step = dict(service=60, pedestrian=26)
for q, h, n in W:
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; D = step.get(h, 30 if h in ("residential", "unclassified") else 22)
    for a in np.arange(D / 2, s[-1], D):
        x, y = (np.interp(a, s, q[:, 0]) + HALF) * k, (np.interp(a, s, q[:, 1]) + HALF) * k
        if 0 <= x < 4095 and 0 <= y < 4095: L[int(y), int(x)] += 1.5 if h in ("primary", "trunk", "secondary") else 1
L = cv2.GaussianBlur(L, (0, 0), 1.25) * 7 + cv2.GaussianBlur(L, (0, 0), 7) * 26; cv2.imwrite(str(OUT / "lights.jpg"), np.clip(np.sqrt(L) * 150, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
with open(OUT / "strips.bin", "wb") as o:
    o.write(np.int32(len(cut)).tobytes())
    for q in cut:
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; a = np.linspace(0, s[-1], 41); r = np.stack([np.interp(a, s, q[:, 0]), np.interp(a, s, q[:, 1])], 1).astype("<f4"); o.write(np.int32(41).tobytes()); o.write(r.tobytes())
print(len(W), "streets,", len(cut), "cut out;", {f.name: round(f.stat().st_size / 1e6, 2) for f in OUT.iterdir()})
