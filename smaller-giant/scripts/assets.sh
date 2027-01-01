#!/usr/bin/env bash
# Everything this film reads is kept in Git: the land from the Valley of Elah to the Dead Sea and the seas round it (map/build_land.py, map/paint_land.py, assets/seas.py),
# the column of the scroll (assets/column.py), the line of Samuel (assets/samuel.py), the letters of the test (assets/fit.py), names and digits (assets/names.py),
# faces, bodies and hands (assets/heads.py, assets/body.py). This only looks whether all of it is there.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/letters assets/textures
for f in land/{vale,way,wide,far}-{h.png,col.jpg,wood.jpg} land/near-{h.png,col.jpg} land/{wide,far}-sea.png letters/{column,samuel}.png letters/fit.bin names/{0,1,2,3,4,5,6,7,8,9,dead-sea}.bin bodies/{giant,boy}.{bin,jpg} faces/{giant,boy,sage,lord1}.{bin,jpg} faces/iris.jpg hands/arm-m.bin; do [ -s "assets/$f" ] || { echo "missing: assets/$f"; exit 1; }; done
echo "all here" | tee assets/map/here.txt
