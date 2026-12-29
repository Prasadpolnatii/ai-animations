"""The road map of the film: real roads, rivers and names round one crossroads in the Catskills, printed the way gas stations gave them away in the 1930s.

    python3 map/print.py RAW OUT FONTS        RAW: folders of the US Census (TIGER/Line 2023, counties 36025 and 36105: roads, linearwater, areawater), h9000.npy

OUT/print-9000.jpg, print-1500.jpg   the ink (white: bare paper), x to the east, y to the south, the crossroads in the middle; the number is the way from the middle to the edge in metres
The word AGLOE is not in it: it is stamped on in the film (letters/agloe.png).
"""
import glob, math, pathlib, sys
import cv2, numpy as np, shapefile
from PIL import Image, ImageDraw, ImageFont
RAW, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True); FONTS = pathlib.Path(sys.argv[3])
LA0, LO0 = 41.96575, -74.90611; KX, KY = 111320 * math.cos(math.radians(LA0)), 111132
INK = dict(black=(38, 40, 46), blue=(38, 74, 128), gold=(222, 158, 34), water=(150, 200, 222), wood=(212, 226, 190), grey=(120, 122, 126))
TOWNS = [("ROSCOE", -611, 3624, 2), ("ROCKLAND", -565, 2265, 1), ("LIVINGSTON MANOR", 6447, 7266, 2), ("COOKS FALLS", -6153, 1987, 1), ("BEAVERKILL", 5850, -1748, 1), ("CRAIGIE CLAIR", 3297, 166, 0), ("BUTTERNUT GROVE", -6980, 938, 0), ("DECKERTOWN", 6079, 4519, 0), ("HAZEL", 2975, 4581, 0), ("JOSCELYN", 3780, 1339, 0), ("TENNANAH LAKE", -5831, 7853, 0), ("METHOL", -8751, 5136, 0)]
HILLS = [("Morton Hill", -680, -2767), ("Rodgers Hill", -2888, -1764), ("Burnt Hill", 4496, 219), ("Fuller Hill", -7666, -7320), ("Stadel Mtn.", -7138, -3480), ("Mary Smith Hill", 5988, -8663)]


def shapes(kind):
    for f in sorted(glob.glob(str(RAW / f"tl_*_{kind}" / "*.shp"))):
        for q in shapefile.Reader(f).iterShapeRecords():
            p = np.array(q.shape.points, float); parts = list(q.shape.parts) + [len(p)]; r = q.record.as_dict()
            for a, b in zip(parts, parts[1:]): yield np.stack([(p[a:b, 0] - LO0) * KX, (LA0 - p[a:b, 1]) * KY], 1), r


OURS = dict(INK); RIVAL = dict(black=(46, 54, 70), blue=(44, 98, 74), gold=(104, 142, 184), water=(178, 214, 218), wood=(233, 226, 194), grey=(128, 124, 116))


def draw(half, N, rival=False):
    INK.update(RIVAL if rival else OURS); CAPS, WEIGHT = ("Gelasio.ttf", 600) if rival else ("JosefinSans.ttf", 700)
    k = N / (2 * half); big = half > 4000; u = N / 8192 * ((1.55 if rival else 1) if big else (3.1 if rival else 2.6)); im = np.full((N, N, 3), 255, np.uint8)
    P = lambda q: np.round((q + half) * k * 16).astype(np.int32).reshape(-1, 1, 2)
    near = lambda q: q[:, 0].min() < half and q[:, 0].max() > -half and q[:, 1].min() < half and q[:, 1].max() > -half
    h = np.load(RAW / "h9000.npy"); n = h.shape[0]; e = (np.arange(N) + .5) / k - half; g = np.clip((e + 9000) / 6, 0, n - 1.01).astype(np.float32); H = cv2.remap(h, *np.meshgrid(g, g), cv2.INTER_LINEAR)      # woods: the high land in pale green
    wood = np.clip((cv2.GaussianBlur(H, (0, 0), 30 * k * 1.6) - 470) / 40, 0, 1)[..., None]; im = (im * (1 - wood) + np.array(INK["wood"]) * wood).astype(np.uint8)
    for q, r in shapes("areawater"):
        if near(q): cv2.fillPoly(im, [P(q)], INK["water"], cv2.LINE_AA, 4)
    for q, r in shapes("linearwater"):
        if near(q): cv2.polylines(im, [P(q)], False, INK["water"], max(1, round((9 if r["FULLNAME"] in ("Beaver Kill", "Willowemoc Crk", "Little Beaver Kill") else 4) * u)), cv2.LINE_AA, 4)
    R = [(q, r) for q, r in shapes("roads") if near(q) and r["MTFCC"] in ("S1100", "S1200", "S1400", "S1630")]; name = lambda r: (r["FULLNAME"] or "")
    main = lambda r: r["MTFCC"] == "S1100" or "17" in name(r) and "Rte" in name(r); state = lambda r: "206" in name(r) or name(r) in ("Co Rd 7", "Co Hwy 7", "State Rte 30")
    for test, back, front, a, b in ((lambda r: not main(r) and not state(r), "black", None, 7, 3.2), (state, "black", "gold", 22, 15), (main, "blue", None, 26, 0)):
        S = [P(q) for q, r in R if test(r)]; cv2.polylines(im, S, False, INK[back], max(1, round(a * u)), cv2.LINE_AA, 4)
        if front: cv2.polylines(im, S, False, INK[front], max(1, round(b * u)), cv2.LINE_AA, 4)
        elif b: cv2.polylines(im, S, False, (255, 255, 255), max(1, round(b * u)), cv2.LINE_AA, 4)
    pic = Image.fromarray(im); d = ImageDraw.Draw(pic); at = lambda x, y: ((x + half) * k, (y + half) * k)
    def font(f, s, w=None):
        t = ImageFont.truetype(str(FONTS / f), max(6, round(s * u)))
        if w: t.set_variation_by_axes([w])
        return t
    def text(x, y, s, f, gap=0, colour="black", halo=5):
        w = sum(d.textlength(c, f) + gap * u for c in s) - gap * u; x -= w / 2
        for pas in (0, 1):
            q = x
            for c in s: d.text((q, y), c, font=f, fill=INK[colour] if pas else (255, 255, 255), stroke_width=0 if pas else round(halo * u), stroke_fill=(255, 255, 255), anchor="ls"); q += d.textlength(c, f) + gap * u
    for s, x, y in HILLS:
        if abs(x) < half * 1.05 and abs(y) < half * 1.05: X, Y = at(x, y); text(X, Y, s, font("Gelasio.ttf", 58, 500), 1, "grey", 4)
    for s, x, y, big_ in TOWNS:
        if abs(x) < half * 1.05 and abs(y) < half * 1.05:
            X, Y = at(x, y); r = (17, 21, 27)[big_] * u; d.ellipse([X - r, Y - r, X + r, Y + r], fill=(255, 236, 150) if big_ else (255, 255, 255), outline=INK["black"], width=max(1, round(5 * u))); text(X, Y - r - 20 * u, s.title() if rival else s, font(CAPS, (58, 74, 104)[big_], WEIGHT), (1, 1, 2)[big_] if rival else (4, 6, 9)[big_])
    if big:                                                                                      # shields with the numbers of the roads
        for s, x, y, test in (("206", -200, 1050, state), ("206", 1200, -5200, state), ("17", -3000, 1200, main), ("17", 2900, 4300, main)):
            Q = np.concatenate([q for q, r in R if test(r)]); x, y = Q[np.argmin(((Q - (x, y)) ** 2).sum(1))]; X, Y = at(x, y); a = 62 * u; d.rounded_rectangle([X - a, Y - a * .72, X + a, Y + a * .72], a * .4, fill=(255, 255, 255), outline=INK["black"], width=round(7 * u)); f = font("JosefinSans.ttf", 70, 700); d.text((X, Y + 6 * u), s, font=f, fill=INK["black"], anchor="mm")
        for i in range(12):                                                                      # letters and numbers round the edge, as on every road map
            c = (i + .5) * N / 12; f = font("JosefinSans.ttf", 66, 600)
            for s, X, Y in ((str(i + 1), c, 70 * u), (str(i + 1), c, N - 50 * u), ("ABCDEFGHIJKL"[i], 60 * u, c), ("ABCDEFGHIJKL"[i], N - 60 * u, c)): d.text((X, Y), s, font=f, fill=INK["blue"], anchor="mm")
        d.rectangle([110 * u, 120 * u, N - 110 * u, N - 110 * u], outline=INK["blue"], width=round(9 * u))
    if rival:                                                                                    # and there it is: the same name on the same empty crossing
        X, Y = at(0, 0); r = 24 * u * (1 if big else .75); d.ellipse([X - r, Y - r, X + r, Y + r], fill=(255, 255, 255), outline=INK["black"], width=max(1, round(6 * u))); text(X, Y - r - 26 * u, "Agloe", font(CAPS, 128 if big else 118, 700), 2)
    pic.save(OUT / f"{'rival' if rival else 'print'}-{half}.jpg", quality=93); print(half, N, len(R), "roads")
    return pic


if __name__ == "__main__":
    draw(9000, 8192); draw(1500, 6144); draw(5000, 8192, True); draw(1250, 4096, True)
    # the word itself, with its little ring: ink on nothing
    W, H = 2048, 1024; m = Image.new("L", (W, H), 0); d = ImageDraw.Draw(m); f = ImageFont.truetype(str(FONTS / "JosefinSans.ttf"), 470); f.set_variation_by_axes([700]); s = "AGLOE"; gap = 40; w = sum(d.textlength(c, f) + gap for c in s) - gap; x = (W - w) / 2
    for c in s: d.text((x, 560), c, font=f, fill=255, anchor="ls"); x += d.textlength(c, f) + gap
    d.ellipse([W / 2 - 90, 720, W / 2 + 90, 900], outline=255, width=34); (OUT.parent / "letters").mkdir(exist_ok=True); m.save(OUT.parent / "letters" / "agloe.png")
