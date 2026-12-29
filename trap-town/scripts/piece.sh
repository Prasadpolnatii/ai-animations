#!/usr/bin/env bash
# One piece of the finished film: its pictures (drawn now, if they are not there yet) with the words on top, as video.
#
#   bash scripts/piece.sh 2160 0 110      # frames 0 to 110 -> out/2160/film/00000.mp4
#
# Pieces do not need each other, so they can be made on different computers (.github/workflows/render.yml) and joined by scripts/join.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
width=$1 a=$2 b=$3 out="out/$1" w="out/$1/words-$2"
if [ "$width" -gt 1500 ]; then rate="-crf 18 -maxrate 38M -bufsize 57M" crisp=7:7:0.30; else rate="-crf 16 -maxrate 24M -bufsize 36M" crisp=5:5:0.30; fi
mkdir -p "$out/film" "$out/log"
bash scripts/pictures.sh "$width" "$a" "$b" > "$out/log/pictures-$a.log"
if [ "${PLAIN:-0}" = 1 ]; then        # only the pictures, nearly without loss: titles and captions are laid over them later (scripts/finish.sh)
  ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$out/pictures/%05d.jpg" -frames:v $((b - a + 1)) -vf "unsharp=$crisp:5:5:0,scale=in_range=pc:in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 11 -g 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$out/film/$(printf %05d "$a").mp4"
  exit
fi
[ -d "$out/bundle" ] || npx remotion bundle --out-dir="$out/bundle" --log=error
rm -rf "$w"
npx remotion render "$out/bundle" Words "$w" --sequence --image-format=png --frames="$a-$b" --scale=$((width / 1080)) --concurrency="${WORDS_AT_ONCE:-1}" --log=error --muted > "$out/log/words-$a.log" 2>&1
all=("$w"/element-*.png); pad=${all[0]##*-}; pad=${pad%.png}
ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$out/pictures/%05d.jpg" -framerate 30 -start_number "$a" -i "$w/element-%0${#pad}d.png" -frames:v $((b - a + 1)) -filter_complex \
  "[0:v]unsharp=$crisp:5:5:0,scale=in_range=pc:in_color_matrix=bt601,format=gbrp[p];[1:v]format=gbrap[w];[p][w]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" \
  -map "[v]" -c:v libx264 -preset medium $rate -g 60 -threads 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$out/film/$(printf %05d "$a").mp4"
rm -rf "$w"
