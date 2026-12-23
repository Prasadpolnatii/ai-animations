#!/usr/bin/env bash
# Draw the film's pictures at 4K (2160x3840), resumable: finished frames are kept, only missing ones are drawn.
# The words and sound go on afterwards (scripts/finish_4k.sh), so a new voice never means redrawing the planet.
#
#   bash scripts/render_4k.sh [workers]      # -> out/4k/pictures/NNNN.jpeg
set -uo pipefail
cd "$(dirname "$0")/.."
workers="${1:-3}" total=2310 size=45
out=out/4k; mkdir -p "$out/pictures" "$out/log"
[ -d "$out/bundle" ] || npx remotion bundle --out-dir="$out/bundle" --log=error
have() { local f; for ((f = $1; f <= $2; f++)); do [ -s "$out/pictures/$(printf %04d "$f").jpeg" ] || return 1; done; }
keep() { # move the finished frames of a part to the pictures folder
  local f n
  for f in "$1"/element-*.jpeg; do
    [ -s "$f" ] || continue
    n=${f##*-}; n=$((10#${n%.jpeg})) # the renderer pads numbers to the length of the last one
    # the newest file may be half written if the renderer was stopped
    ffmpeg -v error -xerror -i "$f" -f null - 2>/dev/null </dev/null && mv "$f" "$out/pictures/$(printf %04d "$n").jpeg"
  done
  rm -rf "$1"
}
chunk() {
  local a=$1 b=$(($1 + size - 1)) tmp="$out/part-$1"
  ((b >= total)) && b=$((total - 1))
  [ -d "$tmp" ] && keep "$tmp"
  have "$a" "$b" && return
  while ((a < b)) && [ -s "$out/pictures/$(printf %04d "$a").jpeg" ]; do a=$((a + 1)); done
  npx remotion render "$out/bundle" Pictures "$tmp" --sequence --image-format=jpeg --jpeg-quality=96 --frames="$a-$b" \
    --scale=2 --gl=swangle --concurrency=1 --log=error --timeout=240000 --muted > "$out/log/$1.log" 2>&1
  keep "$tmp"
}
export -f have keep chunk; export out total size
for pass in 1 2; do seq 0 $size $((total - 1)) | xargs -P "$workers" -I{} bash -c 'chunk {}'; done
echo "$(ls "$out/pictures" | wc -l) of $total pictures"
