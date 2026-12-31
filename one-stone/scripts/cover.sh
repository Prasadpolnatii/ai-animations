#!/usr/bin/env bash
# The cover: the shield from below, the eyes of the guard above its rim, and the words.
#
#   bash scripts/cover.sh 2160      # -> out/cover-2160.jpg
set -euo pipefail
cd "$(dirname "$0")/.."
width="${1:-1080}" high=$((${1:-1080} * 16 / 9)); mkdir -p out
[ -x build/lens ] || OIDN="${OIDN:-$(bash scripts/tools.sh)}" bash lens/build.sh
SET=court LENS_LOOK="1.62,.84,10.66,1.60,1.44,9.39,56" LENS_CACHE="${LENS_CACHE:-cache}" LENS_DETAIL=1 LENS_CLOSE=1 LENS_SPP="${LENS_SPP:-48}" build/lens still out/cover-plain.jpg "$width" "$high" 1.7 > /dev/null
npx remotion still src/index.ts Cover out/cover-words.png --image-format=png --scale=$((width / 1080)) --log=error > /dev/null
ffmpeg -v error -y -i out/cover-plain.jpg -i out/cover-words.png -filter_complex "[0:v]format=gbrp[p];[1:v]format=gbrap[w];[p][w]overlay=format=gbrp,format=yuvj444p" -q:v 2 "out/cover-$width.jpg"
