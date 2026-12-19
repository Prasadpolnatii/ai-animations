"""Adds a z15 city-scale relief layer (first-century Jerusalem) to the 2D map stack.

  python scripts/build_city_relief.py [natural_earth_dir]
"""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_relief as br  # noqa: E402

ROOT = br.ROOT
meta = json.loads((ROOT / "src/data/relief.json").read_text())
meta = [m for m in meta if m["name"] != "city_z15"]
m, _ = br.build("city_z15", 15, (35.200, 31.758, 35.262, 31.797), 1.4, ROOT / "src/data/land_levant.json", smooth=3.2, contour=10, shade_k=0.26)
meta.append(m)
(ROOT / "src/data/relief.json").write_text(json.dumps(meta, indent=1))
print(m)
