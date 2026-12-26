#!/usr/bin/env bash
# Put the words and the sound on the finished pictures.
#
#   bash scripts/finish.sh 1080      # out/1080/pictures -> out/faithful-witness-1080x1920.mp4
#   bash scripts/finish.sh 2160      # out/2160/pictures -> out/faithful-witness-2160x3840.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
export width="${1:-1080}" size=276; out="out/$width"
export last=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['duration']*s['fps'])-1)")
[ "$(ls "$out/pictures" | grep -c "jpg$")" = "$((last + 1))" ] || { echo "pictures are not complete"; exit 1; }
rm -rf "$out/bundle" "$out/film"; npx remotion bundle --out-dir="$out/bundle" --log=error
seq 0 $size "$last" | xargs -P 3 -I{} bash -euc 'b=$(({} + size - 1)); bash scripts/piece.sh "$width" {} $((b > last ? last : b))'
bash scripts/join.sh "$width"
