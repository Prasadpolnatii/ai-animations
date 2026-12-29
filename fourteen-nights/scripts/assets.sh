#!/usr/bin/env bash
# The real map is kept in Git (assets/geo, 49 MB): a satellite picture of the storm of 28 September 2018 and its cloud heights, Sentinel-2 and
# Blue Marble colours, heights of the land, the sea floor round Malta. map/build_map.py and map/pack.py made it from the sources (see map/).
# The writing on stone, chart and papyrus is drawn by assets/lettering.py and kept in assets/letters. Nothing has to be fetched.
set -euo pipefail
cd "$(dirname "$0")/.."
ls -la assets/geo assets/letters
