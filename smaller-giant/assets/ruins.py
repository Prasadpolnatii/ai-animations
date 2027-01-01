"""The empires as giant letters of stone, already broken into the pieces into which they will fall.

    python3 assets/ruins.py        # -> assets/ruins/*.bin : pieces, width | for each piece: x, y of its middle, points, corners | places, normals, what each point is (0 face, 255 fresh break) | corners
"""
import pathlib, struct
import mapbox_earcut as earcut, numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from scipy.spatial import Voronoi
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

import names

HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE / "ruins"; OUT.mkdir(exist_ok=True); WORDS = ["ROME", "CALIPHS", "CRUSADERS", "SULTANS"]; THICK = .42
rng = np.random.default_rng(1947)
warp = lambda p: p + .016 * np.stack([np.sin(p[:, 0] * 23 + 3 * np.sin(p[:, 1] * 17)) + .6 * np.sin(p[:, 1] * 51 + p[:, 0] * 9), np.sin(p[:, 1] * 21 + 3 * np.sin(p[:, 0] * 19) + 1) + .6 * np.sin(p[:, 0] * 47 + p[:, 1] * 13)], 1)       # the same for both neighbours of a crack


def shape(font, w):
    paths, wide = names.outlines(font, w); s = Polygon()
    for p in sorted(paths, key=lambda p: -abs(names.area(p))):
        q = Polygon(p).buffer(0); s = s.difference(q) if s.contains(q.representative_point()) else unary_union([s, q])
    return s, wide


def pieces(s, step=.23):
    x0, y0, x1, y1 = s.bounds; seeds = []
    for _ in range(60000):
        p = np.array([rng.uniform(x0, x1), rng.uniform(y0, y1)])
        if s.buffer(.02).contains(Point(p)) and all(np.hypot(*(p - q)) > step * (.72 + .5 * rng.random()) for q in seeds): seeds.append(p)
        if len(seeds) > 420: break
    far = [np.array([x, y]) * 1.0 for x in (x0 - 9, (x0 + x1) / 2, x1 + 9) for y in (y0 - 9, (y0 + y1) / 2, y1 + 9) if not (x == (x0 + x1) / 2 and y == (y0 + y1) / 2)]
    v = Voronoi(np.array(seeds + far)); out = []
    for i in range(len(seeds)):
        r = v.regions[v.point_region[i]]
        if -1 in r or not r: continue
        ring = np.array(LineString(list(v.vertices[r]) + [v.vertices[r][0]]).segmentize(.045).coords)[:-1]; q = Polygon(warp(ring)).buffer(0).intersection(s)
        for g in getattr(q, "geoms", [q]):
            if g.geom_type == "Polygon" and g.area > 2e-4: out.append(g)
    return out


def solid(g, line):
    P, N, T, I = [], [], [], []
    def add(v, n, t, tri): b = sum(len(q) for q in P); P.append(np.asarray(v, "f")); N.append(np.asarray(n, "f")); T.append(np.full(len(v), t, np.uint8)); I.append(np.asarray(tri, np.uint32).reshape(-1, 3) + b)
    rings = [np.array(g.exterior.coords)[:-1]] + [np.array(h.coords)[:-1] for h in g.interiors]; rings = [r if (names.area(r) > 0) == (i == 0) else r[::-1] for i, r in enumerate(rings)]; v = np.concatenate(rings); t = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3); p, q, r = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; ccw = ((q - p)[:, 0] * (r - p)[:, 1] - (q - p)[:, 1] * (r - p)[:, 0]) > 0
    for z, up in ((THICK / 2, True), (-THICK / 2, False)): add(np.column_stack([v, np.full(len(v), z)]), np.tile([0, 0, 1 if up else -1], (len(v), 1)), 0, np.where((ccw == up)[:, None], t, t[:, ::-1]))
    for r in rings:
        for a, b in zip(r, np.roll(r, -1, 0)):
            d = b - a; l = np.hypot(*d)
            if l < 1e-6: continue
            n = np.array([d[1], -d[0], 0]) / l; outer = line.distance(Point((a + b) / 2)) < 2e-3; k = THICK / 2; add([(*a, -k), (*b, -k), (*b, k), (*a, k)], [n] * 4, 0 if outer else 255, [(0, 1, 2), (0, 2, 3)])
    P, N, T, I = np.concatenate(P), np.concatenate(N), np.concatenate(T), np.concatenate(I); c = np.array([g.centroid.x, g.centroid.y, 0], "f"); return c, P - c, N, T, I


if __name__ == "__main__":
    font = instantiateVariableFont(TTFont(HERE.parent / "public/fonts/Montserrat-latin.woff2"), {"wght": 900})
    for w in WORDS:
        s, wide = shape(font, w); all_ = [solid(g, s.boundary) for g in pieces(s)]
        with open(OUT / f"{w.lower()}.bin", "wb") as f:
            f.write(struct.pack("<If", len(all_), wide))
            for c, p, n, t, i in all_: f.write(struct.pack("<ffII", float(c[0]), float(c[1]), len(p), i.size)); f.write(p.astype("<f4").tobytes() + n.astype("<f4").tobytes() + t.tobytes() + b"\0" * (-len(t) % 4) + i.astype("<u4").tobytes())
        print(w, len(all_), "pieces", f"{wide:.2f} wide", sum(len(q[1]) for q in all_), "points")
