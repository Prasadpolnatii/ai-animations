#!/usr/bin/env bash
# Put the words and the sound on the finished pictures.
#
#   bash scripts/finish.sh 1080      # out/1080/pictures -> out/one-prayer-1080x1920.mp4
#   bash scripts/finish.sh 2160      # out/2160/pictures -> out/one-prayer-2160x3840.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
export width="${1:-1080}"; export scale=$((width / 1080)) out="out/$width"
export total=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['duration']*s['fps']))") size=276
[ "$(ls "$out/pictures" | grep -c "jpg$")" = "$total" ] || { echo "pictures are not complete"; exit 1; }
if [ "$width" -gt 1500 ]; then export rate="-crf 18 -maxrate 40M -bufsize 60M" crisp=7:7:0.30; else export rate="-crf 16 -maxrate 24M -bufsize 36M" crisp=5:5:0.30; fi
rm -rf "$out/bundle" "$out/film"; mkdir -p "$out/film" "$out/log"
npx remotion bundle --out-dir="$out/bundle" --log=error
part() { # words as see-through pictures over the film, then straight to video
  local a=$1 b=$(($1 + size - 1)) w="$out/words-$1"
  ((b >= total)) && b=$((total - 1))
  rm -rf "$w"
  npx remotion render "$out/bundle" Words "$w" --sequence --image-format=png --frames="$a-$b" --scale="$scale" --concurrency=1 --log=error --muted > "$out/log/words-$1.log" 2>&1
  local all=("$w"/element-*.png) pad; pad=${all[0]##*-}; pad=${pad%.png}
  ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$out/pictures/%05d.jpg" -framerate 30 -start_number "$a" -i "$w/element-%0${#pad}d.png" -frames:v $((b - a + 1)) -filter_complex \
    "[0:v]unsharp=$crisp:5:5:0,scale=in_range=pc:in_color_matrix=bt601,format=gbrp[p];[1:v]format=gbrap[w];[p][w]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" \
    -map "[v]" -c:v libx264 -preset medium $rate -g 60 -threads 2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$out/film/$(printf %05d "$a").mp4"
  rm -rf "$w"
}
export -f part
seq 0 $size $((total - 1)) | xargs -P 3 -I{} bash -euc 'part {}'
ls "$out"/film/*.mp4 | sed "s#.*/#file '#; s#\$#'#" > "$out/film/list.txt"
ffmpeg -v error -y -f concat -i "$out/film/list.txt" -i public/audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a pcm_s16le -shortest "$out/raw.mov"
bash scripts/master.sh "$out/raw.mov" "out/one-prayer-${width}x$((width * 16 / 9)).mp4"
