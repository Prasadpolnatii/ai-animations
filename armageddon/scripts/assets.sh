#!/usr/bin/env bash
# Fetch and build everything the picture engine reads (about 230 MB, all outside Git):
#   assets/textures   photographed stone and sand, Poly Haven (CC0)
#   assets/letters    the map names, and the mosaic floor stone by stone
#   assets/map        satellite colour and heights, from three continents down to one hill, and the old roads
# Needs python3 with numpy, scipy, pillow, opencv-python-headless, fonttools and brotli.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/letters cache/tiles
python3 assets/textures.py assets/textures
python3 assets/lettering.py assets/fonts assets/letters
python3 assets/mosaic.py assets/letters
cp -n ../ends-of-the-earth/public/map/{earth-8k.jpg,earth-europe-mena.jpg,globe-rel.jpg,globe-wat.png,clouds.jpg} assets/map/
python3 map/build_map.py cache/tiles assets/map
