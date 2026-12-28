#!/usr/bin/env bash
# Fetch the real land the picture engine reads (outside Git) into assets/map: heights from Greece to Persia, round the seven cities, and at Sardis itself
# (Terrain Tiles on AWS). The words on the gold map, the letter in Greek and the lion are kept in Git (assets/letters, assets/models).
# Needs python3 with numpy and pillow.
set -euo pipefail
cd "$(dirname "$0")/.."
for try in 1 2 3; do python3 map/build_map.py && break; [ $try = 3 ] && exit 1; sleep 20; done
ls -la assets/map assets/letters
