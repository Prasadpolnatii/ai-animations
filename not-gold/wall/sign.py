"""The two royal names of Shoshenq I, traced from Lepsius, Denkmaeler III, Bl. 253 a: "Bright is the form of Ra, chosen by Ra" and "Shoshenq, beloved of Amun".

    python3 wall/sign.py      # -> assets/wall/name.png, both.png      red: 0 deepest .. 255 level with the stone; green: which sign (in the order they are cut) * 10; blue: 255 inside a sign

Coordinates are points of the plate, four times enlarged.
"""
import math, pathlib
import cv2, numpy as np

OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "wall"; K = 3.0                       # points of the picture for one of the drawing
arc = lambda cx, cy, rx, ry, a, b, n=40: [(cx + rx * math.cos(math.radians(t)), cy + ry * math.sin(math.radians(t))) for t in np.linspace(a, b, n)]
def water(x0, x1, y, h=15, n=8, th=9):
    up = [(x0 + (x1 - x0) * i / (2 * n), y + (h if i % 2 == 0 else -h)) for i in range(2 * n + 1)]; return up + [(x + 3, yy + th) for x, yy in up[::-1]]
def smooth(p, k=3):
    p = np.array(p, float)
    for _ in range(k): q = np.roll(p, -1, 0); p = np.stack([.75 * p + .25 * q, .25 * p + .75 * q], 1).reshape(-1, 2)
    return p.tolist()
def stem(x, y0, y1, w=22): return [[(x - 4, y0), (x + 4, y0), (x + 4, y1 + 14), (x - 4, y1 + 14)], [(x - w, y1), (x - w * .4, y1 - 9), (x, y1 - 12), (x + w * .4, y1 - 9), (x + w, y1), (x + 7, y1 + 20), (x - 7, y1 + 20)]]
def bud(x, y0, y1): return smooth([(x, y1), (x + 7, (y0 + y1) / 2), (x + 1, y0), (x - 6, (y0 + y1) / 2)], 2)
def pool(x0, x1, y0, y1, fl, bd, top): return [[(x0, y0), (x1, y0), (x1, y1), (x0, y1)]] + [s for x in fl for s in stem(x, y0, top)] + [bud(x, y0 - 4, top + 20) for x in bd]
line = lambda p, w: [(p, w)]                                                                         # an open line of a given width

RIGHT = [  # each sign: closed shapes, open lines
    ([smooth([(572, 180), (601, 188), (599, 318), (556, 312), (566, 240)], 1), [(590, 316), (600, 316), (600, 380), (590, 380)]], []),
    ([[(622, 205), (773, 205), (773, 231), (622, 231)]] + [[(626 + 23.5 * i, 188), (634 + 23.5 * i, 188), (634 + 23.5 * i, 206), (626 + 23.5 * i, 206)] for i in range(7)], []),
    ([water(612, 788, 284)], []),
    ([[(614, 330), (789, 330), (789, 340), (766, 346), (760, 354), (766, 364), (789, 368), (789, 378), (614, 378), (614, 368), (638, 364), (644, 354), (638, 346), (614, 340)]], []),
    (pool(562, 776, 487, 511, (585, 665, 753), (625, 709), 428), []),
    (pool(566, 768, 602, 627, (592, 666, 748), (629, 707), 546), []),
    ([water(550, 778, 682)], []),
    ([smooth([(626, 783), (655, 752), (668, 714), (690, 706), (690, 783)], 1)], [])]
LEFT = [
    ([arc(285, 193, 64, 53, 0, 360)], []),
    ([smooth([(262, 268), (246, 270), (232, 310), (205, 345), (178, 372), (160, 405), (152, 430), (172, 437), (186, 424), (190, 462), (200, 490), (226, 440), (245, 390), (250, 350), (246, 312), (262, 284)], 2)], []),
    ([arc(345, 333, 43, 38, 180, 360) + [(388, 366), (302, 366)], [(303, 371), (342, 371), (342, 450), (318, 446), (305, 425)], [(347, 371), (388, 371), (386, 425), (372, 446), (347, 450)], arc(345, 300, 20, 9, 180, 360)], [(arc(332, 318, 50, 58, 175, 235, 14), 7), (arc(358, 318, 48, 58, 305, 365, 14), 7), ([(292, 372), (290, 402)], 7), ([(396, 372), (398, 402)], 7), (arc(330, 430, 46, 62, 100, 172, 14), 8), (arc(358, 430, 46, 62, 8, 80, 14), 8)]),
    ([smooth([(190, 526), (222, 526), (222, 560), (240, 606), (280, 630), (330, 640), (372, 660), (398, 694), (352, 664), (300, 652), (252, 640), (222, 612), (204, 584), (196, 592), (192, 642), (182, 642), (184, 570), (192, 566)], 1), [(152, 650), (170, 650), (181, 668), (198, 650), (210, 650), (210, 681), (152, 681)]], []),
    ([arc(345, 573, 54, 53, 0, 360)], []),
    ([water(175, 385, 735)], [])]


def ring(x0, x1, y0, y1):
    r = (x1 - x0) / 2; cx = (x0 + x1) / 2; return arc(cx, y0 + r, r, r * .92, 180, 360, 60) + arc(cx, y1 - r * .8, r, r * .8, 0, 180, 60)


def draw(parts, box, name, order0=1):
    x0, y0, x1, y1 = box; W, H = round((x1 - x0) * K), round((y1 - y0) * K); P = lambda p: np.round((np.array(p, float) - [x0, y0]) * K * 16).astype(np.int32); deep = np.zeros((H, W), np.float32); idx = np.zeros((H, W), np.uint8); inside = np.zeros((H, W), np.uint8); n = order0
    def cut(mask, order, d, swell):                          # sunk: steep at the edge, swelling back in the middle
        dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5) / K; h = np.where(mask > 0, d * np.minimum(1, dist / 1.6) * (1 - swell * (1 - np.exp(-np.maximum(dist - 1.6, 0) / 7))), 0); m = h > deep; deep[m] = h[m]; idx[mask > 0] = order; inside[mask > 0] = 255
    for (cx0, cx1, cy0, cy1), signs in parts:
        rope = np.zeros((H, W), np.uint8)
        for g in (0, 15): cv2.polylines(rope, [P(ring(cx0 + g, cx1 - g, cy0 + g, cy1 - g))], True, 1, round(5.2 * K), cv2.LINE_8, 4)
        cv2.polylines(rope, [P([(cx0 - 4, cy1 + 4), (cx1 + 4, cy1 + 4), (cx1 + 8, cy1 + 16), (cx1 + 4, cy1 + 27), (cx0 - 4, cy1 + 27), (cx0 - 8, cy1 + 16)])], True, 1, round(5 * K), cv2.LINE_8, 4); cut(rope, n, .8, 0); n += 1
        for shapes, opens in signs:
            m = np.zeros((H, W), np.uint8)
            for s in shapes: one = np.zeros((H, W), np.uint8); cv2.fillPoly(one, [P(s)], 1, cv2.LINE_8, 4); cut(one, n, 1.0, .62); m |= one
            for p, w in opens: one = np.zeros((H, W), np.uint8); cv2.polylines(one, [P(p)], False, 1, round(w * K), cv2.LINE_8, 4); cut(one, n, .95, .3)
            n += 1
    deep_ = cv2.GaussianBlur(deep, (0, 0), 1.6); near = cv2.dilate(idx, np.ones((9, 9))); idx = np.where(idx > 0, idx, near); cv2.imwrite(str(OUT / f"{name}.png"), np.dstack([inside, idx * 10, np.round(255 * (1 - deep_)).clip(0, 255).astype(np.uint8)]), [cv2.IMWRITE_PNG_COMPRESSION, 9]); print(name, (W, H), n - 1, "steps"); return deep_


if __name__ == "__main__":
    a = draw([((515, 827, 108, 800), RIGHT)], (465, 70, 877, 860), "name"); b = draw([((515, 827, 108, 800), RIGHT), ((122, 437, 108, 800), LEFT)], (70, 70, 877, 860), "both")
    g = cv2.Sobel(b, cv2.CV_32F, 1, 0, ksize=5) + cv2.Sobel(b, cv2.CV_32F, 0, 1, ksize=5); cv2.imwrite(str(OUT.parent.parent / "cache" / "both.png"), np.clip(128 + g * 26, 0, 255).astype(np.uint8))
