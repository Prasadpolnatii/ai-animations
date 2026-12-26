#!/usr/bin/env bash
# Fetch and build the real maps the picture engine reads (about 80 MB, all outside Git) into assets/map:
#   the Moon's colours and heights (NASA LRO), the lamps of the Earth at night (NASA Black Marble),
#   Egypt to Canaan from Sentinel-2 with real heights, waters and rivers, and the whole Earth of an earlier film.
# Needs python3 with numpy, scipy, pillow, opencv-python-headless and pyshp.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map cache/tiles
for try in 1 2 3; do python3 map/build_map.py cache/tiles assets/map && break; [ $try = 3 ] && exit 1; sleep 20; done
for f in earth-8k.jpg clouds.jpg globe-rel.jpg globe-wat.png; do cp "../ends-of-the-earth/public/map/$f" assets/map/; done
ls -la assets/map
