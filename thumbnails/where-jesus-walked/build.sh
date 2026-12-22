#!/bin/sh
# build.sh WORKDIR [land width] [page scale] : both land renders, then both thumbnails. Run land.py WORKDIR first; three.module.js must be in WORKDIR.
set -e; cd "$(dirname "$0")"; D=$1; W=${2:-3840}; K=${3:-3}; mkdir -p out
F='%23fff0a8","%238a4b00"]]'
node render.mjs $D land $D/land-e.png "w=$W&el=20&dist=132&x=-20&z=6&az=-4&far=300&names=[[\"JUDEA\",34.895,31.80,12.5,\"$F" &
node render.mjs $D land $D/land-f.png "w=$W&el=20&dist=132&x=-32&z=6&az=-4&far=300&names=[[\"JUDEA\",34.93,31.80,14,\"$F" & wait
for v in e f; do node render.mjs $D thumb-$v.html out/walked-thumbnail-$v-4k.jpg $K & done; wait
