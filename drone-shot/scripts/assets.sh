#!/usr/bin/env bash
# Everything this film reads is kept in Git: the land (map/build_land.py, map/old_land.py, map/river.py), the names and the page (assets/names.py), faces and
# hands. Only the picture of the moon (NASA) has to be put where the engine looks for it.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/letters assets/textures
for l in wide near valley tabor far; do for f in h.png col.jpg wood.jpg; do [ -s "assets/land/$l-$f" ] || { echo "missing: assets/land/$l-$f"; exit 1; }; done; done
for f in assets/land/river.bin assets/names/page.png assets/names/dan.bin assets/faces/iris.jpg; do [ -s "$f" ] || { echo "missing: $f"; exit 1; }; done
cp assets/land/moon.jpg assets/map/moon-col.jpg
echo "all here" | tee assets/map/here.txt
