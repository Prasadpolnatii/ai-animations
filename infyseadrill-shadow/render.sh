#!/usr/bin/env bash
# Builds and renders the picture (about 15 minutes on 4 cores), then runs mix.sh.
# Usage: ./render.sh [width height samples]
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p build out
g++ -std=c++20 -O3 -march=native -ffast-math -pthread src/main.cpp -o build/render
W=${1:-1920} H=${2:-1080} N=${3:-6}
./build/render assets/glyphs.txt 0 960 1 "$W" "$H" "$N" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s "${W}x${H}" -r 60 -i - \
  -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 out/video.mp4
[[ -d audio ]] && ./mix.sh
