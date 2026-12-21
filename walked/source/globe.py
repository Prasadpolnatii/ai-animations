# Builds globe.json, the country shapes for the opening and closing globe, from Natural Earth
# admin-0 countries (public domain, https://www.naturalearthdata.com/).
#   python3 globe.py ne_50m_admin_0_countries.geojson ne_10m_admin_0_countries.geojson
# The world comes from the 1:50m file. The six highlighted countries come from the 1:10m file.
import json, sys

HIGHLIGHT = ['Egypt', 'Israel', 'Palestine', 'Jordan', 'Lebanon', 'Syria']
NEAR = (20, 15, 52, 44)  # lon0, lat0, lon1, lat1: neighbours kept in more detail


def simplify(pts, tol):
    if len(pts) < 4:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        L = (dx * dx + dy * dy) ** .5 or 1e-12
        best, idx = 0, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            d = abs(dy * (x - x1) - dx * (y - y1)) / L
            if d > best:
                best, idx = d, i
        if best > tol:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]


def rings(geom):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    for poly in polys:
        for ring in poly:
            yield ring


def pack(feature, tol, digits):
    out = []
    for ring in rings(feature['geometry']):
        m = len(ring) // 2  # closed ring: simplify the two halves so the end points differ
        r = simplify(ring[:m + 1], tol)[:-1] + simplify(ring[m:], tol)
        if len(r) >= 4:
            out.append([round(v, digits) for p in r for v in p])
    return out


def main(world_path, detail_path):
    world = json.load(open(world_path))['features']
    detail = {f['properties']['ADMIN']: f for f in json.load(open(detail_path))['features']}
    countries = []
    for f in world:
        p = f['properties']
        name = p['ADMIN']
        if name in HIGHLIGHT:
            continue
        x, y = p['LABEL_X'], p['LABEL_Y']
        near = NEAR[0] < x < NEAR[2] and NEAR[1] < y < NEAR[3]
        rs = pack(f, .015 if near else .08, 3 if near else 2)
        if rs:
            countries.append({'n': name, 'h': -1, 'l': [round(x, 2), round(y, 2)], 'r': rs})
    for k, name in enumerate(HIGHLIGHT):
        f = detail[name]
        p = f['properties']
        countries.append({'n': name, 'h': k, 'l': [round(p['LABEL_X'], 2), round(p['LABEL_Y'], 2)], 'r': pack(f, .003, 3)})
    json.dump({'countries': countries}, open('globe.json', 'w'), separators=(',', ':'))
    print(len(countries), 'countries,', sum(len(r) // 2 for c in countries for r in c['r']), 'points')


if __name__ == '__main__':
    main(*sys.argv[1:3])
