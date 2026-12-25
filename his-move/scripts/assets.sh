#!/usr/bin/env bash
# Fetch and build everything the picture engine reads (about 15 MB, all outside Git):
#   assets/map        real heights, coasts, rivers and the 127 provinces, cut into 72 x 140 blocks
#   assets/letters    the Hebrew text of Esther, the king's book, the four words, the names on the map
# Needs python3 with numpy, scipy, pillow, opencv-python-headless, fonttools, brotli and pyshp.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/letters cache/tiles
python3 assets/lettering.py assets/letters
python3 map/board_map.py cache/tiles assets/map
python3 map/inlay.py cache/tiles assets/map
