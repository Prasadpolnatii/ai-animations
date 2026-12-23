#!/usr/bin/env bash
# Put the words and the sound on the finished 4K pictures.
#
#   bash scripts/finish_4k.sh        # out/4k/pictures -> out/ends-of-the-earth-2160x3840.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
out=out/4k total=2310 size=330
[ "$(ls "$out/pictures" | wc -l)" = "$total" ] || { echo "pictures are not complete"; exit 1; }
rm -rf "$out/words-bundle" "$out/film"; mkdir -p "$out/film" "$out/log"
npx remotion bundle --out-dir="$out/words-bundle" --log=error
part() { # words as see-through pictures over the planet, then straight to video
  local a=$1 b=$(($1 + size - 1)) w="$out/words-$1"
  ((b >= total)) && b=$((total - 1))
  rm -rf "$w"
  npx remotion render "$out/words-bundle" Words "$w" --sequence --image-format=png --frames="$a-$b" --scale=2 --concurrency=1 \
    --log=error --muted > "$out/log/words-$1.log" 2>&1
  local all=("$w"/element-*.png) pad; pad=${all[0]##*-}; pad=${pad%.png}
  ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$out/pictures/%04d.jpeg" \
    -framerate 30 -start_number "$a" -i "$w/element-%0${#pad}d.png" -frames:v $((b - a + 1)) -filter_complex \
    "[0:v]scale=in_range=pc:in_color_matrix=bt601,format=gbrp[p];[1:v]format=gbrap[w];[p][w]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" \
    -map "[v]" -c:v libx264 -preset medium -crf 18 -maxrate 38M -bufsize 57M -g 60 -threads 2 \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv "$out/film/$(printf %04d "$a").mp4"
  rm -rf "$w"
}
export -f part; export out total size
seq 0 $size $((total - 1)) | xargs -P 2 -I{} bash -euc 'part {}'
ls "$out"/film/*.mp4 | sed "s#.*/#file '#; s#\$#'#" > "$out/film/list.txt"
ffmpeg -v error -y -f concat -i "$out/film/list.txt" -i public/audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a pcm_s16le -t 77 "$out/raw.mov"
bash scripts/master.sh "$out/raw.mov" out/ends-of-the-earth-2160x3840.mp4
