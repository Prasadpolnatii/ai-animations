#!/bin/bash
# finish.sh DIR [music]  -> join the six rendered shots in DIR, mix the sound and encode the delivery file
set -e -o pipefail; D="$(cd "$(dirname "$0")" && pwd)"; O="$(cd "${1:?directory with A..F.mp4}" && pwd)"
python3 "$D/audio/mix_sample.py" "$O/mix.wav" ${2:+"$2"}
for s in A B C D E F; do echo "file '$O/$s.mp4'"; done > "$O/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$O/list.txt" -i "$O/mix.wav" -map 0:v -map 1:a -c:v libx264 -preset slow -crf ${CRF:-16} -pix_fmt yuv420p -profile:v high -level 4.2 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 320k -movflags +faststart "$O/evergreen_sample.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of compact "$O/evergreen_sample.mp4"
