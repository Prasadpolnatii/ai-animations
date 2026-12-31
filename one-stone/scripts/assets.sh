#!/usr/bin/env bash
# Everything this film reads is kept in Git: the wall of Karnak (wall/relief.py, wall/sign.py, from the plates of Lepsius), the front of the bracelet
# (wall/eye.py), the map as a jewel (map/jewel.py), the names (assets/names.py), faces and hands. This only looks whether all of it is there.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/map assets/letters assets/textures
for f in wall/{god,men,col1,col2,name,both,eye}.png wall/rings.json jewel/{near,wide}{.png,-h.png,.json} names/{gibeon,beth-shean,taanach,megiddo}.bin faces/iris.jpg; do [ -s "assets/$f" ] || { echo "missing: assets/$f"; exit 1; }; done
echo "all here" | tee assets/map/here.txt
