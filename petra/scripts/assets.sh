#!/usr/bin/env bash
# Fetch and build everything the picture engine reads (about 200 MB, all outside Git):
#   assets/textures   photographed stone and sand, Poly Haven (CC0)
#   assets/letters    the coin's Nabataean legend, the golden verse, the map names
#   assets/map        satellite colour and heights: Petra, the road to Damascus, the Levant, and the channel's globe
# Needs python3 with numpy, scipy, pillow, opencv-python-headless, fonttools and brotli.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map cache/tiles
python3 assets/textures.py assets/textures
python3 assets/lettering.py assets/fonts assets/letters
cp -n ../ends-of-the-earth/public/map/{earth-8k.jpg,earth-europe-mena.jpg,globe-rel.jpg,globe-wat.png,clouds.jpg} assets/map/
python3 map/build_map.py cache/tiles assets/map levant road petra near damascus
