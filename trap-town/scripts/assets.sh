#!/usr/bin/env bash
# Fetch and build the real Earth the picture engine reads (outside Git) into assets/map: heights and sea floor (NOAA ETOPO 2022, Terrain Tiles), colours (NASA Blue Marble).
# The print on the sail and on the ruler is kept in Git (assets/letters).
# Needs python3 with numpy, scipy, pillow and h5py.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -c "import h5py" 2> /dev/null || pip install -q h5py
mkdir -p assets/map cache/tiles
for try in 1 2 3; do python3 map/build_map.py cache/tiles assets/map && break; [ $try = 3 ] && exit 1; sleep 20; done
rm -rf cache/tiles; ls -la assets/map
