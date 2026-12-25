"""Lines laid into the board's stone, as distances: the coast and the great rivers. 20 steps to a block.

    python map/inlay.py CACHE_DIR OUT_DIR        # after board_map.py

coast.u8    (2801 x 1441) signed distance to the shore, 128 = on it, 63 steps a block, higher = land
rivers.u8   the same grid, distance to the nearest great river, 255 = a block or more
"""
import io, pathlib, subprocess, sys, zipfile
import cv2, numpy as np, shapefile
from scipy.ndimage import distance_transform_edt

CACHE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); H, W, S = 2801, 1441, 20
land = np.fromfile(OUT / "land.u8", np.uint8).reshape(1401, 721); b = (cv2.resize(land, (W, H), interpolation=cv2.INTER_CUBIC) > 127).astype(np.uint8)
d = (distance_transform_edt(b) - distance_transform_edt(1 - b)) / S; np.clip(128 + d * 63, 0, 255).astype(np.uint8).tofile(OUT / "coast.u8")
f = CACHE / "ne_10m_rivers_lake_centerlines.zip"
if not f.exists(): subprocess.run(["curl", "-s", "-f", "--retry", "5", "-o", str(f), "https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip"], check=True)
z = zipfile.ZipFile(f); n = "ne_10m_rivers_lake_centerlines"; r = shapefile.Reader(**{e: io.BytesIO(z.read(f"{n}.{e}")) for e in ("shp", "shx", "dbf")}); img, Q = np.zeros((H * 2, W * 2), np.uint8), 2
names = set()
for s in r.iterShapeRecords():
    if (s.record["scalerank"] or 9) > 4: continue
    p = np.array(s.shape.points)
    if p[:, 0].max() < 14 or p[:, 0].min() > 91 or p[:, 1].max() < 8 or p[:, 1].min() > 44: continue
    names.add(s.record["name"]); parts = list(s.shape.parts) + [len(p)]
    for a, e in zip(parts, parts[1:]): cv2.polylines(img, [np.round(np.stack([(p[a:e, 1] - 8) / .5 * S * Q, (91 - p[a:e, 0]) / .55 * S * Q], -1) * 16).astype(np.int32)], False, 255, 1, cv2.LINE_8, 4)
q = distance_transform_edt(img == 0)[::2, ::2] / S / Q; np.clip(q * 255, 0, 255).astype(np.uint8).tofile(OUT / "rivers.u8"); print(len(names), "rivers:", ", ".join(sorted(x for x in names if x))[:400])
