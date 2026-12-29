#!/usr/bin/env bash
# Two files to give away, made from the joined film: a master for uploading (about 54 megabits a second) and a lighter copy
# for sending (under 400 MB). The pieces themselves are kept nearly without loss, so the joined film is much heavier than needed.
#
#   bash scripts/deliver.sh out/fourteen-nights-2160x3840.mp4 OUT_DIR      # -> OUT_DIR/master.mp4, OUT_DIR/copy.mp4
set -euo pipefail
in="$1" out="$2"; mkdir -p "$out"; same="-g 60 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a copy -movflags +faststart"
ffmpeg -v error -y -i "$in" -map 0:v -map 0:a -c:v libx264 -preset veryfast -crf 19 -maxrate 36M -bufsize 54M $same "$out/copy.mp4"; echo "copy ready"
ffmpeg -v error -y -i "$in" -map 0:v -map 0:a -c:v libx264 -preset fast -crf 17 -maxrate 54M -bufsize 81M $same "$out/master.mp4"; echo "master ready"
ls -la "$out"
