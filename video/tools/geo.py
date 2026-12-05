"""Build the episode's territory shapes from Natural Earth 10m data (public domain).

Historic borders are drawn by hand only where no modern feature defines them (inland frontiers);
everywhere else they are cut by real geography, so the fills hug the actual coastline, lakes and rivers:

* Kingdom of Israel (northern kingdom, c. 780 BC, Jeroboam II, 2 Kings 14:25):
  frontier polygon ∩ Natural Earth land, minus the Sea of Galilee and the Dead Sea.
* Assyria (c. 780 BC, before Tiglath-Pileser III's expansion): frontier polygon ∩ the land east of the
  Euphrates (Natural Earth river centreline), from Carchemish down to the Suhu region.

Ancient frontiers are approximate; scholarly maps differ by tens of km.

Usage: python geo.py <natural_earth_dir> <out.json>
needs: shapely  (ne_10m_land / ne_10m_lakes / ne_10m_rivers_lake_centerlines .geojson from
https://github.com/nvkelso/natural-earth-vector/tree/master/geojson)
"""
import json
import sys

from shapely.geometry import LineString, Polygon, box, shape
from shapely.ops import unary_union

ne, out = sys.argv[1], sys.argv[2]
WIN = box(30, 28, 50, 40)


def load(name, keep=lambda p: True):
    fc = json.load(open(f"{ne}/{name}.geojson"))
    return [(f["properties"], shape(f["geometry"])) for f in fc["features"] if keep(f["properties"]) and shape(f["geometry"]).intersects(WIN)]


land = unary_union([g for _, g in load("ne_10m_land")]).intersection(WIN)
lakes = {p["name"]: g for p, g in load("ne_10m_lakes")}
rivers = load("ne_10m_rivers_lake_centerlines")


def river(names, start):
    """Chain a river's centreline pieces (endpoints don't always match exactly) from `start` downstream."""
    parts = []
    for p, g in rivers:
        if p.get("name") in names:
            parts += [list(l.coords) for l in (g.geoms if hasattr(g, "geoms") else [g]) if l.coords[0] != l.coords[-1]]
    d2 = lambda a, b: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
    # first piece: the one with an endpoint nearest the start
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
    return LineString(line)


# ---------------- Kingdom of Israel ----------------
ISRAEL_FRONTIER = Polygon([
    (34.40, 32.12),  # offshore, Yarkon mouth (border with Philistia/Judah) — clipped by the coast
    (34.55, 32.60), (34.70, 32.98),  # offshore north to the Carmel / Acco plain
    (35.08, 33.06), (35.30, 33.10), (35.52, 33.14),  # Galilee hills / Phoenician (Tyrian) frontier
    (35.64, 33.25),  # Dan
    (35.86, 33.32),  # Hermon foothills
    (36.10, 33.18), (36.35, 33.02),  # Bashan
    (36.48, 32.70), (36.40, 32.35),  # Hauran / Gilead east
    (36.18, 32.05), (35.95, 31.80),  # Gilead south (Ammon/Moab frontier)
    (35.65, 31.60), (35.50, 31.62),  # into the Dead Sea ("Sea of the Arabah") — cut by its shore
    (35.40, 31.82), (35.28, 31.88),  # Jericho → Bethel (frontier with Judah)
    (35.12, 31.95), (34.95, 32.02), (34.78, 32.07),
])
israel = ISRAEL_FRONTIER.intersection(land).difference(lakes["Sea of Galilee"]).difference(unary_union([g for n, g in lakes.items() if n == "Dead Sea"]))

# ---------------- Assyria ----------------
euph = river(("Firat", "Al Furat", "Euphrates"), (38.98, 37.9))  # north → south
coords = list(euph.coords)
# from the Taurus foothills above Carchemish down to the Suhu region near Anah
seg = [c for c in coords if c[1] <= 37.25 and c[0] <= 41.95]
east_of_euphrates = Polygon(seg + [(50, seg[-1][1] - 0.5), (50, 40), (seg[0][0], 40)]).buffer(0)
ASSYRIA_FRONTIER = Polygon([
    (37.6, 37.15), (38.4, 37.30), (38.9, 37.45), (39.8, 37.58), (40.3, 37.95),  # Taurus / Amedi
    (40.9, 37.85), (41.5, 37.72), (42.3, 37.48), (43.2, 37.33), (44.0, 37.18),  # Tur Abdin → Hakkari
    (44.6, 36.88), (45.1, 36.45), (45.55, 35.75), (45.80, 35.05), (45.62, 34.45),  # Zagros foothills
    (45.05, 34.12), (44.35, 33.98), (43.85, 34.05), (43.10, 34.10),  # Diyala / Babylonian frontier
    (42.40, 34.25), (41.95, 34.40),  # Suhu, back to the Euphrates
    (37.6, 34.40),
])
assyria = ASSYRIA_FRONTIER.intersection(east_of_euphrates).intersection(land)

tigris = river(("Dicle", "Tigris"), (39.17, 38.42))
jordan = river(("Jordan",), (35.86, 33.6))


def rings(geom, tol):
    geom = geom.simplify(tol, preserve_topology=True)
    polys = list(geom.geoms) if geom.geom_type == "MultiPolygon" else [geom]
    polys = [p for p in polys if p.area > 0.002]
    res = []
    for p in polys:
        res.append([[round(x, 3), round(y, 3)] for x, y in p.exterior.coords])
        res += [[[round(x, 3), round(y, 3)] for x, y in r.coords] for r in p.interiors]
    return res


def lines(geom, clip, tol):
    g = geom.intersection(clip.buffer(-0.02)).simplify(tol)
    parts = list(g.geoms) if hasattr(g, "geoms") else [g]
    return [[[round(x, 3), round(y, 3)] for x, y in l.coords] for l in parts if isinstance(l, LineString) and l.length > 0.1]


res = {
    "israel": rings(israel, 0.004),
    "assyria": rings(assyria, 0.008),
    "israelRivers": lines(jordan, israel.buffer(0.03), 0.004),
    "assyriaRivers": lines(tigris, assyria, 0.008),
}
json.dump(res, open(out, "w"), separators=(",", ":"))
print({k: sum(len(r) for r in v) for k, v in res.items()}, "rings:", {k: len(v) for k, v in res.items()})
