#!/usr/bin/env bash
# Fetch and build everything the picture engine reads (about 390 MB, all outside Git):
#   assets/textures   photographed stone and sand, Poly Haven (CC0)
#   assets/letters    the names of the rivers, the phone's search, the carved doors, the last pages of the Bible
#   assets/map        satellite colour, heights and sea floor, the four rivers and the lost river systems
# Needs python3 with numpy, scipy, pillow, opencv-python-headless, fonttools, brotli and pyshp.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/letters cache/tiles
python3 assets/textures.py assets/textures
python3 assets/lettering.py assets/fonts assets/letters
python3 assets/relics.py assets/fonts assets/letters
cp -n ../ends-of-the-earth/public/map/{earth-8k.jpg,earth-europe-mena.jpg,globe-rel.jpg,globe-wat.png,clouds.jpg} assets/map/
python3 map/build_map.py cache/tiles assets/map
