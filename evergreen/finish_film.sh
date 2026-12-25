#!/bin/bash
# finish_film.sh DIR MUSIC  -> join the rendered chunks in DIR, mix the sound, encode the delivery file
# COPY=1: the chunks are already in delivery quality, so the picture is joined as it is
set -e -o pipefail; D="$(cd "$(dirname "$0")" && pwd)"; O="$(cd "${1:?directory with 01_0000.mp4 ...}" && pwd)"
python3 "$D/audio/mix_film.py" "$O/mix.wav" "${2:?the score, Winter Journey}"
ls "$O"/[0-2][0-9]_[0-9][0-9][0-9][0-9].mp4 | sed "s/.*/file '&'/" > "$O/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$O/list.txt" -i "$O/mix.wav" -map 0:v -map 1:a \
  $([ -n "$COPY" ] && echo "-c:v copy" || echo "-c:v libx264 -preset slow -crf ${CRF:-16} -pix_fmt yuv420p -profile:v high -level 4.2 -color_primaries bt709 -color_trc bt709 -colorspace bt709") \
  -c:a aac -b:a 320k -movflags +faststart "$O/evergreen.mp4"
N=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "$O/evergreen.mp4" | tr -d ,); echo "$N frames"; [ "$N" = 4272 ] || { echo "expected 4272 frames: a chunk is missing or cut short"; exit 1; }
