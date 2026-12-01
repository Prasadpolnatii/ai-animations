#!/usr/bin/env bash
# Master an audio-only mix (for YouTube's multi-language audio track): the same chain as
# master.sh (fast limiter, two-pass EBU R128 loudnorm to -15 LUFS, -1.5 dBTP), out to AAC in .m4a.
#
#   bash scripts/master-audio.sh out/te-raw.wav out/paul-telugu-audio.m4a
set -euo pipefail
in="$1"
out="$2"
target="I=-15:TP=-1.5:LRA=11"
limiter="alimiter=limit=0.8:attack=3:release=60:level=false"
stats=$(ffmpeg -hide_banner -nostats -i "$in" -af "$limiter,loudnorm=$target:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { printf '%s' "$stats" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
ffmpeg -hide_banner -nostats -y -i "$in" -vn -c:a aac -b:a 256k -ar 48000 -ac 2 \
  -af "$limiter,loudnorm=$target:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset)" \
  -movflags +faststart "$out" 2>/dev/null
ffmpeg -hide_banner -nostats -i "$out" -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|Peak:"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$out"
