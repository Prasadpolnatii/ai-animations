"""Names that stand in the land as solid letters, and the page of the Bible that lies over it.

    python assets/names.py        # assets/names/*.bin (solid words), assets/names/page.png (Deuteronomy 34:1-4 as printed, for the land itself)

Solid words: Montserrat Black, one letter high = 1, standing on y = 0, the middle at x = 0, facing +z, with a bevel round every edge.
"""
import pathlib, struct, sys
import mapbox_earcut as earcut, numpy as np, pyclipper
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE / "names"; OUT.mkdir(exist_ok=True)
WORDS = ["GILEAD", "DAN", "NAPHTALI", "EPHRAIM", "MANASSEH", "JUDAH", "THE SEA", "NEGEV", "JERICHO", "ZOAR", "WEST", "NORTH", "SOUTH", "EAST", "TABOR", "NEBO"]
THICK, BEVEL, SPACE = .26, .035, .035


def outlines(font, text):
    """Closed lines of the word, one letter high = 1."""
    cmap, glyphs, cap = font.getBestCmap(), font.getGlyphSet(), font["OS/2"].sCapHeight; x, out = 0.0, []
    for ch in text:
        name = cmap[ord(ch)]; pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen); here, last = [], None
        for op, a in pen.value:
            if op == "moveTo": here = [a[0]]
            elif op == "lineTo": here.append(a[0])
            elif op == "qCurveTo":
                pts = list(a); p0 = here[-1]
                for i in range(len(pts) - 1):
                    c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); here += [tuple((1 - t) ** 2 * np.array(p0) + 2 * t * (1 - t) * np.array(c) + t * t * np.array(e)) for t in np.linspace(0, 1, 9)[1:]]; p0 = e
            elif op == "curveTo":
                p0, (c1, c2, e) = here[-1], a; here += [tuple((1 - t) ** 3 * np.array(p0) + 3 * t * (1 - t) ** 2 * np.array(c1) + 3 * t * t * (1 - t) * np.array(c2) + t ** 3 * np.array(e)) for t in np.linspace(0, 1, 13)[1:]]
            elif op in ("closePath", "endPath") and len(here) > 2: out.append(np.array([(p[0] / cap + x, p[1] / cap) for p in here])); here = []
        x += glyphs[name].width / cap + SPACE
    w = max(p[:, 0].max() for p in out); return [p - [w / 2, 0] for p in out], w


def area(p): return .5 * float(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]))


def solid(paths):
    K = 1 << 20; c = pyclipper.Pyclipper(); c.AddPaths([[(int(a * K), int(b * K)) for a, b in p] for p in paths], pyclipper.PT_SUBJECT, True); tree = c.Execute2(pyclipper.CT_UNION, pyclipper.PFT_NONZERO, pyclipper.PFT_NONZERO); P, N, I = [], [], []
    def add(v, n, tri): base = sum(len(q) for q in P); P.append(np.asarray(v, np.float32)); N.append(np.asarray(n, np.float32)); I.append(np.asarray(tri, np.uint32).reshape(-1, 3) + base)
    def flat(rings, z, up):                                      # a face with holes
        v = np.concatenate(rings); t = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3); p, q, r = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; ccw = ((q - p)[:, 0] * (r - p)[:, 1] - (q - p)[:, 1] * (r - p)[:, 0]) > 0; t = np.where((ccw == up)[:, None], t, t[:, ::-1]); add(np.column_stack([v, np.full(len(v), z)]), np.tile([0, 0, 1 if up else -1], (len(v), 1)), t)
    def wall(r, z0, z1, off, tilt):                              # along one line, from (r, z0) to (r moved inward by `off`, z1); round where the line is round
        n = len(r); d = np.roll(r, -1, 0) - r; d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]; out = np.column_stack([d[:, 1], -d[:, 0]]); before = np.roll(out, 1, 0); soft = (out * before).sum(1) > .80; mean = out + before; mean /= np.linalg.norm(mean, axis=1)[:, None]; miter = 1 / np.maximum((mean * out).sum(1), .35); v, nn, t = [], [], []
        for i in range(n):
            j = (i + 1) % n; na, nb = (mean[i] if soft[i] else out[i]), (mean[j] if soft[j] else out[i]); a0, b0, a1, b1 = r[i], r[j], r[i] - mean[i] * miter[i] * off, r[j] - mean[j] * miter[j] * off; k = len(v); v += [(*a0, z0), (*b0, z0), (*a1, z1), (*b1, z1)]; c_ = np.cos(tilt); s_ = np.sin(tilt); nn += [(*(na * c_), s_), (*(nb * c_), s_), (*(na * c_), s_), (*(nb * c_), s_)]; t += [(k, k + 1, k + 2), (k + 1, k + 3, k + 2)] if z1 > z0 else [(k, k + 2, k + 1), (k + 1, k + 2, k + 3)]
        add(v, nn, t)
    def inward(r, off): d = np.roll(r, -1, 0) - r; d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]; out = np.column_stack([d[:, 1], -d[:, 0]]); mean = out + np.roll(out, 1, 0); mean /= np.linalg.norm(mean, axis=1)[:, None]; return r - mean * (off / np.maximum((mean * out).sum(1), .35))[:, None]
    def clean(p): p = np.array(p, float) / K; keep = np.linalg.norm(p - np.roll(p, 1, 0), axis=1) > 2e-3; return p[keep]
    def walk(node):
        for ch in node.Childs:
            if not ch.IsHole:
                rings = [clean(ch.Contour)] + [clean(h.Contour) for h in ch.Childs]; rings = [r if (area(r) > 0) == (i == 0) else r[::-1] for i, r in enumerate(rings)]; T = THICK / 2; small = [inward(r, BEVEL) for r in rings]; flat(small, T, True); flat(rings, -T, False)
                for r in rings: wall(r, -T, T - BEVEL, 0, 0); wall(r, T - BEVEL, T, BEVEL, np.pi / 4)
                for h in ch.Childs: walk(h)
    walk(tree); return np.concatenate(P), np.concatenate(N), np.concatenate(I)


def page():
    """King James Version, Deuteronomy 34:1-4, set like a printed Bible: the names a little darker."""
    W, H = 4200, 5880; im = Image.new("L", (W, H), 255); d = ImageDraw.Draw(im); body, bold = (ImageFont.truetype(str(HERE / f"fonts/eb-garamond-latin-{w}-normal.ttf"), 238) for w in (400, 600)); head = ImageFont.truetype(str(HERE / "fonts/eb-garamond-latin-600-normal.ttf"), 250); num = ImageFont.truetype(str(HERE / "fonts/eb-garamond-latin-600-normal.ttf"), 128)
    text = "~1 And Moses went up from the plains of Moab unto the mountain of *Nebo, to the top of Pisgah, that is over against Jericho. And the LORD shewed him all the land of *Gilead, unto *Dan, ~2 And all *Naphtali, and the land of *Ephraim, and *Manasseh, and all the land of *Judah, unto the utmost sea, ~3 And the south, and the plain of the valley of *Jericho, the city of palm trees, unto *Zoar. ~4 And the LORD said unto him, This is the land which I sware unto Abraham, unto Isaac, and unto Jacob, saying, I will give it unto thy seed: I have caused thee to see it with thine eyes, but thou shalt not go over thither."
    d.text((W / 2, 215), "DEUTERONOMY 34", font=head, fill=0, anchor="mm"); rows, row, x = [], [], 0; left, right, gap = 300, W - 300, 62
    for w in text.split():
        f = num if w[0] == "~" else bold if w[0] == "*" else body; s = w.lstrip("~*"); L = d.textlength(s, font=f)
        if x + L > right - left: rows.append(row); row, x = [], 0
        row.append((s, f, L)); x += L + gap
    rows.append(row); y = 590
    for i, r in enumerate(rows):
        used = sum(q[2] for q in r); g = (right - left - used) / max(1, len(r) - 1) if i < len(rows) - 1 else gap; x = left
        for s, f, L in r: d.text((x, y - (62 if f is num else 0)), s, font=f, fill=0 if f is not body else 26, anchor="ls"); x += L + g
        y += 306
    print("page:", len(rows), "lines, ends at", y, "of", H); im.save(OUT / "page.png", optimize=True)


if __name__ == "__main__":
    font = instantiateVariableFont(TTFont(HERE.parent / "public/fonts/Montserrat-latin.woff2"), {"wght": 900})
    for w in WORDS:
        paths, wide = outlines(font, w); p, n, i = solid(paths); (OUT / f"{w.replace(' ', '-').lower()}.bin").write_bytes(struct.pack("IIf", len(p), len(i), wide) + p.astype("f").tobytes() + n.astype("f").tobytes() + i.astype(np.uint32).tobytes()); print(w, len(p), "points", len(i), "triangles", f"{wide:.2f} wide")
    page()
