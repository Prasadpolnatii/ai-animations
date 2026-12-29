#!/usr/bin/env bash
# Everything this film reads is kept in Git: the valley (map/build_valley.py, map/print.py), London (map/london.py), the lettering (map/letters.py) and the
# town photographed for its own cards (scripts/bake.sh). Nothing has to be fetched before drawing.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/textures
for f in assets/valley/wide.bin assets/valley/near.bin assets/london/page.jpg assets/london/strips.bin assets/letters/deed.png assets/town/all.jpg; do [ -s "$f" ] || { echo "missing: $f"; exit 1; }; done
echo "all here" | tee assets/map/here.txt
