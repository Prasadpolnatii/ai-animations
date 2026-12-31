"""The front of the bracelet of Shoshenq I (Egyptian Museum Cairo, JE 72184): the healed eye of Horus over a chequered basket. Redrawn, not a photograph.

    python3 wall/eye.py      # -> assets/wall/eye.png      red: which stone (0 gold, 60 lapis, 120 turquoise, 180 honey, 240 white), green: distance to the next gold wire (0..255 = 0..1 mm), square of 40 mm
"""
import math, pathlib
import cv2, numpy as np
OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "wall"; N = 1600; K = N / 40
P = lambda p: [np.int32(np.round(np.array(p, float) * K * 16))]
def curve(pts, n=60):                                       # a soft line through points
    p = np.array(pts, float); q = [p[0]]
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for t in np.linspace(0, 1, n // (len(p) - 1) + 1)[1:]: q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t ** 3))
    return np.array(q)
def ribbon(pts, w0, w1, w2=None):                            # a band along a line: its width at the start, the end (and the middle)
    q = curve(pts); t = np.linspace(0, 1, len(q)); w = np.interp(t, [0, .5, 1], [w0, w2 or (w0 + w1) / 2, w1]) / 2; d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; n = np.column_stack([-d[:, 1], d[:, 0]]); return np.concatenate([q + n * w[:, None], (q - n * w[:, None])[::-1]])
im = np.zeros((N, N), np.uint8); put = lambda p, v: cv2.fillPoly(im, P(p), v, cv2.LINE_8, 4)
put([(0, 0), (40, 0), (40, 40), (0, 40)], 180)                                                             # the ground: honey-coloured stone
for i in range(12):                                                                                        # the basket: a half round of little squares
    for j in range(5):
        x0, y0 = 5 + 2.5 * i, 28.2 + 1.9 * j; cx, cy = x0 + 1.25 - 20, y0 + .95 - 28.2
        if (cx / 15.4) ** 2 + (cy / 9.6) ** 2 < 1: put([(x0, y0), (x0 + 2.5, y0), (x0 + 2.5, y0 + 1.9), (x0, y0 + 1.9)], (60, 120, 181)[(i + j) % 3])
put(ribbon([(7, 9.4), (12, 6.4), (19, 5.4), (27, 6.6), (34.5, 10.2)], 1.6, .9, 2.3), 60)                    # brow
eye = np.concatenate([curve([(7.6, 16.4), (12.5, 12.2), (18.5, 10.9), (24.5, 12.6), (29.6, 16.6)]), curve([(29.6, 16.6), (24, 19.2), (18, 20.1), (12.5, 19.0), (7.6, 16.4)])]); put(eye, 240)
c = [(18.3 + 4.35 * math.cos(a), 15.5 + 4.35 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 80)]; m = np.zeros_like(im); cv2.fillPoly(m, P(eye), 1, cv2.LINE_8, 4); k = np.zeros_like(im); cv2.fillPoly(k, P(c), 1, cv2.LINE_8, 4); im[(m > 0) & (k > 0)] = 61
put(ribbon([(6.0, 16.6), (11.5, 11.9), (18.4, 10.0), (25.4, 11.8), (36.0, 18.6)], .9, 1.1, 1.6), 60); put(ribbon([(6.0, 16.6), (12.0, 19.9), (18.4, 21.0), (25.0, 19.7), (30.5, 16.9)], .9, .9, 1.5), 60)
put([(15.2, 20.6), (18.9, 20.8), (17.6, 28.0), (16.2, 28.0)], 60)                                          # the falcon's mark under the eye
put(ribbon([(20.2, 20.6), (24.2, 25.6), (30.0, 27.0), (33.3, 24.4), (32.0, 21.4), (29.4, 21.9), (29.7, 24.0)], 1.7, .8, 1.5), 60)
edge = np.zeros_like(im); f = 14; e = cv2.Canny(im, 1, 3); lap = (cv2.morphologyEx(im, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0) | (e > 0); d = cv2.distanceTransform((~lap).astype(np.uint8), cv2.DIST_L2, 5) / K
im[:int(.9 * K)] = im[-int(.9 * K):] = 0; im[:, :int(.9 * K)] = im[:, -int(.9 * K):] = 0; cv2.imwrite(str(OUT / "eye.png"), np.dstack([np.zeros_like(im), np.clip(d * 255, 0, 255).astype(np.uint8), im]), [cv2.IMWRITE_PNG_COMPRESSION, 9]); print("eye", im.shape)
