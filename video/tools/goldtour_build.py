"""Build the 3D golden-tour dataset from OpenStreetMap (ODbL, © OpenStreetMap contributors).

Inputs (Overpass JSON, `out geom`): road files and one building file. Output: a compact JSON in local metres
(x east, z south, origin = ORIGIN) with
  roads:     [[class, x0, z0, x1, z1, ...], ...]   class 0 major, 1 tertiary, 2 minor street, 3 path/track
  buildings: [[height, x0, z0, x1, z1, ...], ...]  outer ring, simplified; landmark footprints removed
  stops:     {key: [x, z]}
  routes:    [[x0, z0, x1, z1, ...], ...]          shortest street path between consecutive stops
Usage: python tools/goldtour_build.py OUT.json ROADS.json[,ROADS2.json] BUILDINGS.json
"""
import json
import math
import sys

import networkx as nx
import numpy as np

ORIGIN = (31.70431, 35.20735)  # Church of the Nativity
STOPS = {  # OSM positions (named features)
    'rachel': (31.71935, 35.20209),
    'manger': (31.70444, 35.20673),
    'nativity': (31.70431, 35.20735),
    'milk': (31.70325, 35.20875),
    'shepherds': (31.70748, 35.22942),
    'herodium': (31.66561, 35.24182),
}
ORDER = ['rachel', 'manger', 'nativity', 'milk', 'shepherds', 'herodium']
KX = 111320 * math.cos(math.radians(ORIGIN[0]))
KZ = 110574
CLASS = {'motorway': 0, 'trunk': 0, 'primary': 0, 'secondary': 0, 'tertiary': 1, 'residential': 2, 'unclassified': 2,
         'living_street': 2, 'pedestrian': 2, 'service': 2, 'footway': 3, 'steps': 3, 'track': 3}


def xz(lat, lon):
    return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)


def dp(pts, tol):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    ab = b - a
    n = np.hypot(*ab)
    d = np.abs(np.cross(ab, pts - a)) / n if n > 1e-9 else np.hypot(*(pts - a).T)
    i = int(np.argmax(d))
    if d[i] > tol:
        return np.vstack([dp(pts[: i + 1], tol)[:-1], dp(pts[i:], tol)])
    return np.array([a, b])


def flat(pts):
    return [round(float(v), 1) for p in pts for v in p]


out_path, road_files, bld_file = sys.argv[1], sys.argv[2].split(','), sys.argv[3]
ways = {}
for f in road_files:
    for e in json.load(open(f))['elements']:
        if e['type'] == 'way' and 'geometry' in e and e['tags'].get('highway') in CLASS:
            ways[e['id']] = e

roads, G = [], nx.Graph()
for e in ways.values():
    pts = np.array([xz(p['lat'], p['lon']) for p in e['geometry']])
    c = CLASS[e['tags']['highway']]
    roads.append([c] + flat(dp(pts, 1.5)))
    if c <= 3:
        for (n0, p0), (n1, p1) in zip(zip(e['nodes'], pts), zip(e['nodes'][1:], pts[1:])):
            w = float(np.hypot(*(p1 - p0))) * (1.0 if c <= 2 else 1.6)  # prefer streets over paths
            G.add_edge(n0, n1, weight=w)
            G.nodes[n0]['p'] = p0
            G.nodes[n1]['p'] = p1

stops = {k: xz(*v) for k, v in STOPS.items()}
node_ids = list(G.nodes)
node_xy = np.array([G.nodes[n]['p'] for n in node_ids])
comp = max(nx.connected_components(G), key=len)
in_comp = np.array([n in comp for n in node_ids])


def nearest(p):
    d = np.hypot(*(node_xy - np.array(p)).T)
    d[~in_comp] = 1e12
    return node_ids[int(np.argmin(d))]


routes = []
for a, b in zip(ORDER, ORDER[1:]):
    path = nx.shortest_path(G, nearest(stops[a]), nearest(stops[b]), weight='weight')
    pts = np.vstack([[stops[a]], [G.nodes[n]['p'] for n in path], [stops[b]]])
    routes.append(flat(dp(pts, 2.0)))
    print(f'route {a} -> {b}: {len(path)} nodes, {sum(np.hypot(*np.diff(pts, axis=0).T)) / 1000:.2f} km')

buildings = []
rng = np.random.default_rng(7)
for e in json.load(open(bld_file))['elements']:
    if e['type'] != 'way' or 'geometry' not in e:
        continue
    pts = np.array([xz(p['lat'], p['lon']) for p in e['geometry']])
    cxz = pts.mean(axis=0)
    if min(np.hypot(*(cxz - np.array(s))) for s in stops.values()) < 40:
        continue  # the golden landmark models stand here
    lv = e['tags'].get('building:levels')
    try:
        h = float(lv) * 3.2
    except (TypeError, ValueError):
        h = float(rng.choice([6, 7, 9, 10, 12, 13, 16], p=[0.15, 0.2, 0.2, 0.2, 0.12, 0.08, 0.05]))
    s = dp(pts, 0.8)
    if len(s) >= 4:
        buildings.append([round(h, 1)] + flat(s[:-1]))

json.dump({'origin': ORIGIN, 'stops': {k: [round(v[0], 1), round(v[1], 1)] for k, v in stops.items()}, 'order': ORDER,
           'roads': roads, 'buildings': buildings, 'routes': routes}, open(out_path, 'w'), separators=(',', ':'))
print(len(roads), 'roads,', len(buildings), 'buildings ->', out_path)
