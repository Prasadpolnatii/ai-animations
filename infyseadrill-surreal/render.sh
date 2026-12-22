#!/usr/bin/env bash
# Builds the renderer and writes out/video.mp4 in resumable chunks. Usage: ./render.sh [width height spp]
set -euo pipefail
cd "$(dirname "$0")"
W=${1:-1920} H=${2:-1080} SPP=${3:-4} FRAMES=540 CHUNK=30
mkdir -p build out
[ build/render -nt src/main.cpp ] || g++ -std=c++20 -O3 -march=native -ffast-math -pthread src/main.cpp -o build/render
: > out/list.txt
for ((s = 0; s < FRAMES; s += CHUNK)); do
  f=out/$(printf 'c%dx%d_%d_%04d' "$W" "$H" "$SPP" "$s").mp4
  if [ ! -f "$f" ]; then
    ./build/render assets "$s" $((s + CHUNK)) 1 "$W" "$H" "$SPP" |
      ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s "${W}x${H}" -r 30 -i - \
        -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p \
        -colorspace bt709 -color_primaries bt709 -color_trc bt709 "$f.part.mp4"
    mv "$f.part.mp4" "$f"
  fi
  echo "file '$(basename "$f")'" >> out/list.txt
done
ffmpeg -v error -y -f concat -safe 0 -i out/list.txt -c copy out/video.mp4
