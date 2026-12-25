#!/usr/bin/env bash
# Join the pieces in out/WIDTH/film and put the sound under them.
#
#   bash scripts/join.sh 2160                                 # the mix, mastered now
#   bash scripts/join.sh 2160 out/big-ben-1080x1920.mp4       # exactly the sound of a film that is finished already
set -euo pipefail
cd "$(dirname "$0")/.."
width="${1:-2160}" sound="${2:-}" out="out/${1:-2160}" name="out/big-ben-${1:-2160}x$((${1:-2160} * 16 / 9)).mp4"
total=$(python3 -c "import json; s=json.load(open('src/score.json')); print(round(s['duration']*s['fps']))")
ls "$out"/film/*.mp4 | sed "s#.*/#file '#; s#\$#'#" > "$out/film/list.txt"
ffmpeg -v error -y -f concat -i "$out/film/list.txt" -c copy "$out/silent.mp4"
have=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$out/silent.mp4" | tr -d ,)
[ "$have" = "$total" ] || { echo "the pieces make $have frames, the film has $total"; exit 1; }
if [ -n "$sound" ]; then
  ffmpeg -v error -y -i "$out/silent.mp4" -i "$sound" -map 0:v -map 1:a -c copy -movflags +faststart "$name"
else
  ffmpeg -v error -y -i "$out/silent.mp4" -i public/audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a pcm_s16le "$out/raw.mov"
  bash scripts/master.sh "$out/raw.mov" "$name"
fi
rm -f "$out/silent.mp4"; ls -la "$name"
