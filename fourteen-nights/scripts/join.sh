#!/usr/bin/env bash
# Join the pieces in out/WIDTH/film, put the sound under them and master it.
#
#   bash scripts/join.sh 2160      # -> out/fourteen-nights-2160x3840.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
width="${1:-1080}" out="out/${1:-1080}"
total=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['duration']*s['fps']))")
ls "$out"/film/*.mp4 | sed "s#.*/#file '#; s#\$#'#" > "$out/film/list.txt"
ffmpeg -v error -y -f concat -i "$out/film/list.txt" -i public/audio/mix.wav -map 0:v -map 1:a -c:v copy -af "apad=whole_len=$((total * 1600)),atrim=end_sample=$((total * 1600))" -c:a pcm_s16le "$out/raw.mov"        # 1600 samples a picture: the sound is exactly as long as the film
have=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$out/raw.mov")
[ "$have" = "$total" ] || { echo "the pieces make $have frames, the film has $total"; exit 1; }
bash scripts/master.sh "$out/raw.mov" "out/fourteen-nights-${width}x$((width * 16 / 9)).mp4"
