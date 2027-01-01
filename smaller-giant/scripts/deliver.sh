#!/usr/bin/env bash
# Two files to give away, made from the joined film: a master for uploading (about 54 megabits a second) and a lighter copy
# for sending (under 400 MB). The pieces themselves are kept nearly without loss, so the joined film is much heavier than needed.
#
#   bash scripts/deliver.sh out/smaller-giant-2160x3840.mp4 OUT_DIR      # -> OUT_DIR/master.mp4, OUT_DIR/copy.mp4
set -euo pipefail
in="$1" out="$2"; mkdir -p "$out"; same="-g 60 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a copy -movflags +faststart"
light=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in" | awk '{r = int(385 * 8.388608 / $1 * 10) / 10 - 0.3; print (r < 36 ? r : 36)}')        # megabits a second: a long film gets fewer, so that the copy stays under 400 MiB
ffmpeg -v error -y -i "$in" -map 0:v -map 0:a -c:v libx264 -preset veryfast -crf 19 -maxrate ${light}M -bufsize ${light}M $same "$out/copy.mp4"; echo "copy ready, at most $light megabits a second"
ffmpeg -v error -y -i "$in" -map 0:v -map 0:a -c:v libx264 -preset fast -crf 17 -maxrate 54M -bufsize 81M $same "$out/master.mp4"; echo "master ready"
ls -la "$out"
