#!/usr/bin/env bash
# Everything this film reads is kept in Git: the earth (map/world.py), the land round the cliff, the column of the scroll and the pages (assets/column.py, assets/paper.py),
# the broken letters of the empires (assets/ruins.py), faces and hands. This only looks whether all of it is there.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/letters assets/textures
for f in world/{earth,lands,shore}{-h.png,.json} world/{earth,lands}-{col.jpg,moss.png} letters/{column,news,codex,years}.png letters/{pen,stand-scroll,stand-codex}.bin ruins/{rome,caliphs,crusaders,sultans}.bin faces/iris.jpg; do [ -s "assets/$f" ] || { echo "missing: assets/$f"; exit 1; }; done
echo "all here" | tee assets/map/here.txt
