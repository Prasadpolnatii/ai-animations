#!/usr/bin/env bash
# Fetch and build the real geography the picture engine reads (about 75 MB, all outside Git) into assets/map: heights, coasts, rivers and
# colours from the Himalaya to Jerusalem, Mount Everest 30 m a point, and the whole Earth for the stitched globe.
# The lettering, the Bible page, the papyrus and the places of the coins are kept in Git (assets/letters); to make them again:
#   python3 assets/lettering.py public/fonts assets/letters && python3 assets/pages.py assets/letters && python3 assets/digits.py assets/letters
# Needs python3 with numpy, scipy, pillow, opencv-python-headless and pyshp.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map cache/tiles
for try in 1 2 3; do python3 map/build_map.py cache/tiles assets/map && break; [ $try = 3 ] && exit 1; sleep 20; done
ls -la assets/map
