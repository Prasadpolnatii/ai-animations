#!/usr/bin/env bash
# Lay the words over pieces that were drawn without them ("words": false in .github/render.json), and add the sound.
#
#   bash scripts/lay.sh 1080 PIECES_DIR          # PIECES_DIR/NNNNN.mp4 (first picture) -> out/on-the-wall-1080x1920.mp4
#
# The words are drawn once (out/words, transparent pictures) and kept: delete the folder when a title has changed.
set -euo pipefail
cd "$(dirname "$0")/.."
width=$1 from=$(realpath "$2") out="out/$1"; total=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['duration']*s['fps']))")
if [ "$(ls out/words 2>/dev/null | grep -c png || true)" != "$total" ]; then rm -rf out/bundle out/words; npx remotion bundle --out-dir=out/bundle --log=error > /dev/null; npx remotion render out/bundle Words out/words --sequence --image-format=png --scale=$((width / 1080)) --concurrency=4 --log=error --muted; fi
if [ "$width" -gt 1500 ]; then rate="-crf 18 -maxrate 38M -bufsize 57M"; else rate="-crf 16 -maxrate 24M -bufsize 36M"; fi
first=$(ls out/words | head -1); pad=${first##*-}; pad=${pad%.png}; export rate pad=${#pad} out from; rm -rf "$out/film"; mkdir -p "$out/film"
ls "$from"/[0-9]*.mp4 | sed 's#.*/##; s#\.mp4##' | xargs -P 4 -I{} bash -euc 'ffmpeg -v error -y -i "$from/{}.mp4" -framerate 30 -start_number $((10#{})) -i "out/words/element-%0${pad}d.png" -filter_complex "[0:v]scale=in_color_matrix=bt709:in_range=tv,format=gbrp[p];[1:v]format=gbrap[w];[p][w]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" -map "[v]" -c:v libx264 -preset medium $rate -g 60 -threads 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$out/film/{}.mp4"'
bash scripts/join.sh "$width"
