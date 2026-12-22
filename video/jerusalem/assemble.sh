#!/bin/bash
# assemble.sh WORK CHUNKDIR OUT.mp4 [HEIGHT]: join the rendered pieces in cut order, burn titles and captions (picture only; sound is added by tools/mux_final.py)
set -e; W=$1; C=$2; O=$3; H=${4:-1080}; : > "$W/list.txt"
while read -r id n; do for ((a = 0; a < n; a += 48)); do f=$(printf '%s/%s_%05d.mp4' "$C" "$id" "$a"); [ -f "$f" ] || { echo "missing $f"; exit 1; }; echo "file '$(realpath "$f")'" >> "$W/list.txt"; done; done < "$W/cut.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$W/list.txt" -vf "pad=1920:1080:0:138:black,ass=$W/film.ass:fontsdir=$W/fonts,scale=-2:$H,format=yuv420p" -c:v libx264 -preset medium -crf ${CRF:-17} -r 24 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$O"
ffprobe -v error -show_entries stream=nb_frames,width,height -of csv=p=0 "$O"
