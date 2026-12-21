"""Natural Earth 10m time zones -> a compact GeoJSON-ish list the reels can draw: [{z, places, type, coordinates}].
December corrections: New Zealand on daylight time (+13). Rings are simplified (Douglas-Peucker, TOL degrees) and
rounded to 2 decimals; ring winding is kept as in the shapefile (outer rings clockwise, as d3-geo expects).
Usage: /home/user/tools/tts-venv/bin/python tools/tz_build.py ne_10m_time_zones.shp src/xmasworld/tz.json [TOL]
"""
import json
import sys

import numpy as np
import shapefile
from shapely.geometry import box, shape

src, out = sys.argv[1], sys.argv[2]
TOL = float(sys.argv[3]) if len(sys.argv) > 3 else 0.06


def dp(pts, tol):
    if len(pts) < 4:
        return pts
    a, b = pts[0], pts[-1]
    ab = b - a
    n = np.hypot(*ab)
    d = np.abs(np.cross(ab, pts - a)) / n if n > 1e-12 else np.hypot(*(pts - a).T)
    i = int(np.argmax(d))
    if d[i] > tol:
        return np.vstack([dp(pts[: i + 1], tol)[:-1], dp(pts[i:], tol)])
    return np.array([a, b])


def area(r):
    x, y = r[:, 0], r[:, 1]
    return 0.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))


feats = []
r = shapefile.Reader(src)
for sr in r.iterShapeRecords():
    d = sr.record.as_dict()
    z = float(d["zone"])
    places = d["places"]
    if places.strip() == "New Zealand":
        z += 1  # NZDT in December
    # clip away the poles (60S-84N): pole-touching rings make d3 fill the whole visible disk at some angles
    g = shape(sr.shape.__geo_interface__).buffer(0).intersection(box(-180, -60, 180, 84))
    if g.is_empty:
        continue
    polys = []
    for poly in getattr(g, "geoms", [g]):
        if poly.geom_type != "Polygon":
            continue
        rings = []
        for k, ring in enumerate([poly.exterior, *poly.interiors]):
            s = dp(np.array(ring.coords), TOL)
            if len(s) < 4:
                continue
            s = np.round(s, 2)
            # d3-geo: exterior rings clockwise, holes counter-clockwise (planar shoelace < 0 = clockwise)
            if (area(s) > 0) == (k == 0):
                s = s[::-1]
            rings.append(s.tolist())
        if rings and len(rings[0]) >= 4:
            polys.append(rings)
    if polys:
        feats.append({"z": z, "places": places, "type": "MultiPolygon", "coordinates": polys})
json.dump(feats, open(out, "w"), separators=(",", ":"))
print(len(feats), "zones,", sum(len(ring) for f in feats for p in f["coordinates"] for ring in p), "points ->", out)
