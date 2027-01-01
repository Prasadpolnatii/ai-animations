#!/usr/bin/env bash
# The cover: the smaller giant inside the larger one of light, and the stone before the lens, with the words.
#
#   bash scripts/cover.sh 2160      # -> out/cover-2160.jpg
set -euo pipefail
cd "$(dirname "$0")/.."
width="${1:-1080}" high=$((${1:-1080} * 16 / 9)); mkdir -p out
[ -x build/lens ] || OIDN="${OIDN:-$(bash scripts/tools.sh)}" bash lens/build.sh
LENS_COVER=1 LENS_SHUTTER=0.02 LENS_LOOK="-0.9,251.80,14.3975,0.10,252.66,20.3975,41.5,0.0005" LENS_CACHE="${LENS_CACHE:-cache}" LENS_DETAIL="${LENS_DETAIL:-1}" LENS_SPP="${LENS_SPP:-32}" build/lens still out/cover-plain.jpg "$width" "$high" 65.45 > /dev/null
npx remotion still src/index.ts Cover out/cover-words.png --image-format=png --scale=$((width / 1080)) --log=error > /dev/null
ffmpeg -v error -y -i out/cover-plain.jpg -i out/cover-words.png -filter_complex "[0:v]format=gbrp[p];[1:v]format=gbrap[w];[p][w]overlay=format=gbrp,format=yuvj444p" -q:v 2 "out/cover-$width.jpg"
