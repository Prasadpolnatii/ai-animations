"""Ancient territories with exact natural edges (same method as the Jonah / How-Christianity-Spread maps).

Hand-placed frontier lines are used ONLY where no modern feature defines the border (inland frontiers);
everywhere else the shape is cut by real Natural Earth 10m geography, so it hugs the actual coastline,
the Dead Sea and Sea of Galilee shores and the Euphrates. Neighbours share the same frontier points, so
borders meet exactly. Inland hand frontiers get a deterministic organic wiggle (keyed on each segment's
endpoints, so shared frontiers stay identical); coasts, lakes and the Euphrates are never jittered. Ancient frontiers are approximate; scholarly maps differ by tens of km, and the
film says so on screen.

usage (from video/): python3 tools/make_territories.py NE_GEOJSON_DIR  ->  src/data/territories.geo.json
"""
import hashlib
import json
import math
import sys

from shapely.geometry import LineString, Polygon, box, mapping, shape
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

ne = sys.argv[1]
WIN = box(15, 15, 60, 45)


def load(name):
    fc = json.load(open(f"{ne}/{name}.geojson"))
    return [(f["properties"], shape(f["geometry"])) for f in fc["features"] if shape(f["geometry"]).intersects(WIN)]


land = unary_union([g for _, g in load("ne_10m_land")]).intersection(WIN)
lakes = load("ne_10m_lakes")
seas = unary_union([g for p, g in lakes if p.get("name") in ("Dead Sea", "Sea of Galilee")])
rivers = load("ne_10m_rivers_lake_centerlines")


def river(names, start):
    """Chain a river's centreline pieces from `start` downstream (from the Jonah geo.py)."""
    parts = []
    for p, g in rivers:
        if p.get("name") in names:
            parts += [list(l.coords) for l in (g.geoms if hasattr(g, "geoms") else [g]) if l.coords[0] != l.coords[-1]]
    d2 = lambda a, b: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
    cur = min(parts, key=lambda c: min(d2(c[0], start), d2(c[-1], start)))
    if d2(cur[-1], start) < d2(cur[0], start):
        cur = cur[::-1]
    parts.remove(cur)
    line = cur[:]
    while parts:
        tip = line[-1]
        nxt = min(parts, key=lambda c: min(d2(c[0], tip), d2(c[-1], tip)))
        if min(d2(nxt[0], tip), d2(nxt[-1], tip)) > 0.05 ** 2:
            break
        parts.remove(nxt)
        line += (nxt if d2(nxt[0], tip) <= d2(nxt[-1], tip) else nxt[::-1])[1:]
    return line


euph = river(("Firat", "Al Furat", "Euphrates"), (38.98, 37.9))  # north → south

# ---------- shared frontiers (so neighbours meet exactly)
ISRAEL_ARAM = [(35.64, 33.25), (35.86, 33.32), (36.10, 33.18), (36.35, 33.02), (36.48, 32.70)]  # Dan → Hermon → Bashan
ASSYRIA_BABYLONIA = [(45.62, 34.45), (45.05, 34.12), (44.35, 33.98), (43.85, 34.05), (43.10, 34.10), (42.40, 34.25), (41.95, 34.40)]
ISRAEL_MOAB = [(36.18, 32.05), (35.95, 31.86), (35.80, 31.84), (35.58, 31.84)]  # Gilead's south edge, north of Nebo/Medeba
JUDAH_NORTH = [(35.58, 31.84), (35.40, 31.86), (35.28, 31.88), (35.12, 31.92), (34.95, 32.0)]  # Jericho → Bethel line



def _noise(a, b, t):
    """Deterministic organic offset along segment a→b, keyed on the (sorted) endpoints so a frontier
    shared by two neighbours gets the very same wiggle in both. 0 at the endpoints."""
    h = hashlib.md5(f"{a[0]:.4f},{a[1]:.4f}|{b[0]:.4f},{b[1]:.4f}".encode()).digest()
    ph = [h[i] / 255 * 2 * math.pi for i in range(4)]
    L = math.dist(a, b)
    u = t * L  # distance along, in degrees
    v = (0.60 * math.sin(u / 0.11 * 2 * math.pi / 2.2 + ph[0]) + 0.30 * math.sin(u / 0.045 * 2 * math.pi / 2.2 + ph[1])
         + 0.16 * math.sin(u / 0.019 * 2 * math.pi / 2.2 + ph[2]) + 0.08 * math.sin(u / 0.009 * 2 * math.pi / 2.2 + ph[3]))
    return min(0.032, 0.10 * L) * math.sin(math.pi * t) ** 0.5 * v


def organic(ring, exact=()):
    """Densify a hand-drawn ring and wiggle each inland segment (perpendicular, deterministic).
    Segments whose both endpoints are in `exact` (river-derived edges) are left untouched."""
    exact = set(exact)
    out = []
    n = len(ring)
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        out.append(a)
        if a == b or (a in exact and b in exact):
            continue
        flip = (b < a)
        ca, cb = (b, a) if flip else (a, b)  # canonical direction
        L = math.dist(ca, cb)
        nx, ny = -(cb[1] - ca[1]) / L, (cb[0] - ca[0]) / L
        k = max(2, int(L / 0.018))
        pts = []
        for j in range(1, k):
            t = j / k
            d = _noise(ca, cb, t)
            pts.append((ca[0] + (cb[0] - ca[0]) * t + nx * d, ca[1] + (cb[1] - ca[1]) * t + ny * d))
        out += pts[::-1] if flip else pts
    return out


T = {}

# Kingdom of Israel (northern kingdom; frontier from the Jonah geo.py, Gilead cut north of Mesha's Medeba)
T["israel"] = Polygon(organic(
    [(34.40, 32.12), (34.55, 32.60), (34.70, 32.98), (35.08, 33.06), (35.30, 33.10), (35.52, 33.14)]
    + ISRAEL_ARAM + [(36.40, 32.35)] + ISRAEL_MOAB + JUDAH_NORTH[1:] + [(34.78, 32.07)]
))

# Moab (Mesha, 9th c. BC): Medeba/Nebo plateau south past the Arnon to the Zered; west edge = the Dead Sea shore
T["moab"] = Polygon(organic(
    ISRAEL_MOAB[::-1][:3]  # (35.58,31.84) → (35.80,31.84) → (35.95,31.86): shared with Israel
    + [(36.18, 31.80), (36.30, 31.55), (36.27, 31.15), (36.05, 30.95), (35.75, 30.95), (35.55, 30.98),
       (35.47, 31.05), (35.45, 31.30), (35.47, 31.74)]  # desert edge, the Zered, then up the Dead Sea (cut by its shore)
))

# Judah (c. 700 BC): Bethel line south to the Negev; Shephelah (Lachish, Azekah) west to the Philistine frontier
T["judah"] = Polygon(organic(
    JUDAH_NORTH[::-1] + [(35.47, 31.74), (35.45, 31.30), (35.40, 31.05), (35.30, 30.92), (34.95, 30.85),
                          (34.62, 31.00), (34.68, 31.30), (34.76, 31.55), (34.80, 31.78), (34.88, 31.95)]
))

# Aram-Damascus (9th c. BC): Beqaa and Anti-Lebanon to the Hauran and the desert edge
T["aram"] = Polygon(organic(ISRAEL_ARAM + [(37.10, 32.75), (37.25, 33.40), (36.95, 34.05), (36.45, 34.38), (35.98, 34.10), (35.72, 33.72), (35.70, 33.42)]))

# Assyria (Jonah geo.py frontier): Taurus, Zagros foothills, the Babylonian frontier; west edge = the Euphrates
seg = [c for c in euph if c[1] <= 37.25 and c[0] <= 41.95]
east_of_euphrates = Polygon(seg + [(50, seg[-1][1] - 0.5), (50, 40), (seg[0][0], 40)]).buffer(0)
T["assyria"] = Polygon(organic(
    [(37.6, 37.15), (38.4, 37.30), (38.9, 37.45), (39.8, 37.58), (40.3, 37.95), (40.9, 37.85), (41.5, 37.72), (42.3, 37.48),
     (43.2, 37.33), (44.0, 37.18), (44.6, 36.88), (45.1, 36.45), (45.55, 35.75), (45.80, 35.05)]
    + ASSYRIA_BABYLONIA + [(37.6, 34.40)]
)).intersection(east_of_euphrates)

# Babylonia (6th c. BC): south of the Assyrian frontier, the Euphrates' west bank (Babylon, Borsippa) to the Gulf
west_bank = [(x - 0.3, y) for x, y in euph if y <= 34.0 and y >= 30.9]
T["babylonia"] = Polygon(organic(
    ASSYRIA_BABYLONIA + west_bank + [(47.2, 30.2), (48.6, 29.7), (48.9, 30.6), (47.9, 31.4), (47.0, 32.4), (46.2, 33.3), (45.9, 33.9)],
    exact=west_bank,  # the Euphrates edge stays the river's own line
))

# Persis (Achaemenid homeland, Fars): Zagros to the Gulf coast
T["persia"] = Polygon(organic([(49.7, 30.6), (51.0, 31.0), (52.5, 31.4), (54.0, 31.0), (55.3, 29.8), (54.8, 28.2), (53.0, 27.3), (51.0, 27.8), (49.6, 29.6)]))

# Roman Judaea (AD 6–41: Judea, Samaria, Idumea): outline from How-Christianity-Spread build-regions.mjs
T["judaea"] = Polygon(organic(
    [(34.3, 32.75), (34.95, 32.73), (35.08, 32.63), (35.28, 32.49), (35.42, 32.45), (35.56, 32.42), (35.55, 32.3), (35.53, 32.12),
     (35.55, 31.95), (35.54, 31.85), (35.56, 31.77), (35.47, 31.73), (35.44, 31.62), (35.39, 31.5), (35.4, 31.31), (35.39, 31.1),
     (35.3, 30.95), (34.95, 30.88), (34.62, 31.02), (34.4, 31.3), (34.3, 31.6)]
))

# Roman Achaia (from 27 BC): the Peloponnese and central Greece south of Thessaly, with Euboea
T["achaia"] = Polygon(organic([(20.9, 39.05), (21.8, 39.0), (22.6, 38.92), (23.4, 39.1), (24.6, 38.95), (24.7, 37.6), (23.6, 36.1), (22.3, 36.15), (21.2, 36.6), (20.5, 37.7), (20.3, 38.5)]))

out = {}
for k, poly in T.items():
    g = poly.buffer(0).intersection(land).difference(seas)
    g = g.simplify(0.003, preserve_topology=True)
    polys = [p for p in (g.geoms if g.geom_type == "MultiPolygon" else [g]) if p.area > 0.002]
    g = unary_union([orient(p, sign=-1.0) for p in polys])  # clockwise exteriors, as d3-geo expects
    polys = [orient(p, sign=-1.0) for p in (g.geoms if g.geom_type == "MultiPolygon" else [g])]
    geom = mapping(polys[0]) if len(polys) == 1 else {"type": "MultiPolygon", "coordinates": [mapping(p)["coordinates"] for p in polys]}
    def rnd(o):
        return round(o, 4) if isinstance(o, float) else [rnd(x) for x in o] if isinstance(o, (list, tuple)) else o
    out[k] = {"type": "Feature", "properties": {"key": k}, "geometry": {"type": geom["type"], "coordinates": rnd(geom["coordinates"])}}
    print(f"{k:10s} parts={len(polys)} area={g.area:.3f}")
json.dump(out, open("src/data/territories.geo.json", "w"), separators=(",", ":"))
